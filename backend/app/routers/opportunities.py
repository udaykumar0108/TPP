from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload
from sqlalchemy.exc import IntegrityError

from app.models.provider import ProviderOpportunity
from app.auth import get_current_user, require_roles
from app.database import get_db
from app.models import Notification, Opportunity, OpportunityType, Participation, ParticipationStatus, Role, User
from app.schemas import OpportunityCreate, OpportunityRead, Page, ParticipationRead
from app.services import notify, notify_students


router = APIRouter(prefix="/api/opportunities", tags=["Module 23 - Opportunities"])
Db = Annotated[Session, Depends(get_db)]
CurrentUser = Annotated[User, Depends(get_current_user)]


def _visible_opportunity(db: Session, opportunity_id: int, user: User) -> Opportunity:
    opportunity = db.get(Opportunity, opportunity_id)
    if opportunity is None:
        raise HTTPException(status_code=404, detail="Opportunity not found")
    if opportunity.is_published or user.role == Role.ADMIN.value or opportunity.provider_id == user.id:
        return opportunity
    has_participation = (
        user.role == Role.STUDENT.value
        and db.query(Participation.id)
        .filter_by(student_id=user.id, opportunity_id=opportunity_id)
        .first()
        is not None
    )
    if has_participation:
        return opportunity
    raise HTTPException(status_code=404, detail="Opportunity not found")


@router.get("", response_model=Page[OpportunityRead])
def discover_opportunities(
    db: Db,
    user: CurrentUser,
    opportunity_type: OpportunityType | None = None,
    category: str | None = Query(default=None, max_length=100),
    search: str | None = Query(default=None, max_length=200),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
):
    query = db.query(Opportunity).filter(Opportunity.is_published.is_(True))
    if user.role == Role.ADMIN.value:
        query = db.query(Opportunity)
    elif user.role == Role.PROVIDER.value:
        query = db.query(Opportunity).filter(
            (Opportunity.is_published.is_(True)) | (Opportunity.provider_id == user.id)
        )
    if opportunity_type:
        query = query.filter(Opportunity.opportunity_type == opportunity_type.value)
    if category:
        query = query.filter(Opportunity.category.ilike(f"%{category}%"))
    if search:
        needle = f"%{search}%"
        query = query.filter(or_(Opportunity.title.ilike(needle), Opportunity.description.ilike(needle)))
    total = query.count()
    items = (
        query.order_by(Opportunity.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return {"items": items, "page": page, "page_size": page_size, "total": total}


@router.get("/{opportunity_id}", response_model=OpportunityRead)
def get_opportunity(opportunity_id: int, db: Db, user: CurrentUser):
    return _visible_opportunity(db, opportunity_id, user)


@router.post("", response_model=OpportunityRead, status_code=status.HTTP_201_CREATED)
def create_opportunity(
    payload: OpportunityCreate,
    db: Db,
    user: Annotated[User, Depends(require_roles(Role.PROVIDER, Role.ADMIN))],
):
    if user.role != Role.ADMIN.value and not user.provider_approved:
        raise HTTPException(status_code=403, detail="Provider approval is required to publish opportunities")
    opportunity = Opportunity(
        provider_id=user.id,
        opportunity_type=payload.opportunity_type.value,
        **payload.model_dump(exclude={"opportunity_type"}),
    )
    db.add(opportunity)
    db.commit()
    db.refresh(opportunity)
    return opportunity


@router.post("/{opportunity_id}/publish", response_model=OpportunityRead)
def publish_opportunity(
    opportunity_id: int,
    db: Db,
    user: Annotated[User, Depends(require_roles(Role.PROVIDER, Role.ADMIN))],
):
    opportunity = db.get(Opportunity, opportunity_id)
    if opportunity is None or (user.role != Role.ADMIN.value and opportunity.provider_id != user.id):
        raise HTTPException(status_code=404, detail="Opportunity not found")
    if user.role != Role.ADMIN.value and not user.provider_approved:
        raise HTTPException(status_code=403, detail="Provider approval is required to publish opportunities")
    if opportunity.is_published:
        return opportunity
    if db.get(ProviderOpportunity, opportunity.id):
        raise HTTPException(409, "Use the provider dashboard to publish this listing")
    opportunity.is_published = True
    notify_students(
        db,
        "New opportunity available",
        f"{opportunity.title} is now open for registration.",
        "OPPORTUNITY_PUBLISHED",
        opportunity.id,
    )
    db.commit()
    db.refresh(opportunity)
    return opportunity


@router.post("/{opportunity_id}/register", response_model=ParticipationRead, status_code=status.HTTP_201_CREATED)
def register_for_opportunity(
    opportunity_id: int,
    db: Db,
    user: Annotated[User, Depends(require_roles(Role.STUDENT))],
):
    opportunity = db.get(Opportunity, opportunity_id)
    if opportunity is None or not opportunity.is_published:
        raise HTTPException(status_code=404, detail="Opportunity not found")
    deadline = opportunity.registration_deadline
    if deadline and (deadline.replace(tzinfo=timezone.utc) if deadline.tzinfo is None else deadline) < datetime.now(timezone.utc):
        raise HTTPException(status_code=409, detail="Registration deadline has passed")
    if db.query(Participation.id).filter_by(student_id=user.id, opportunity_id=opportunity_id).first():
        raise HTTPException(status_code=409, detail="You are already registered for this opportunity")
    participation = Participation(
        student_id=user.id,
        opportunity_id=opportunity.id,
        status=(
            ParticipationStatus.PENDING.value
            if opportunity.requires_approval
            else ParticipationStatus.REGISTERED.value
        ),
    )
    db.add(participation)
    try:
        db.flush()
        notify(
            db,
            opportunity.provider_id,
            "New participant registration",
            "A student registered for one of your opportunities.",
            "PARTICIPATION_CREATED",
            "participation",
            participation.id,
        )
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="You are already registered for this opportunity") from None
    return (
        db.query(Participation)
        .options(joinedload(Participation.opportunity))
        .filter_by(id=participation.id)
        .one()
    )


