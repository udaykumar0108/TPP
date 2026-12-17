from datetime import date, datetime, time, timezone
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth import get_current_user, require_roles
from app.database import get_db
from app.models import Opportunity, OpportunityType, Participation, Role, StudentProfile, TPOProfile, User


router = APIRouter(prefix="/api/events", tags=["Events"])
Db = Annotated[Session, Depends(get_db)]
CurrentUser = Annotated[User, Depends(get_current_user)]


class EventPayload(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    description: str = Field(min_length=2)
    date: date
    time: time
    venue: str = Field(min_length=1, max_length=200)
    type: str = Field(min_length=1, max_length=50)
    status: Literal["Draft", "Published"] = "Draft"


def _role(user: User) -> str:
    return str(getattr(user.role, "value", user.role))


def _event_read(event: Opportunity) -> dict[str, object]:
    starts_at = event.starts_at
    return {
        "id": event.id,
        "title": event.title,
        "description": event.description,
        "date": starts_at.date().isoformat() if starts_at else "",
        "time": starts_at.strftime("%H:%M") if starts_at else "",
        "venue": event.location or "",
        "type": event.category or "Event",
        "status": "Published" if event.is_published else "Draft",
    }


def _tpo_college_id(db: Session, user: User) -> int:
    profile = db.query(TPOProfile).filter_by(user_id=user.id).first()
    if profile is None:
        raise HTTPException(status_code=403, detail="TPO account has no assigned college")
    return profile.college_id


def _student_college_id(db: Session, user: User) -> int | None:
    profile = db.query(StudentProfile).filter_by(user_id=user.id).first()
    return profile.college_id if profile else None


def _get_event(db: Session, event_id: int) -> Opportunity:
    event = db.get(Opportunity, event_id)
    if event is None or event.opportunity_type != OpportunityType.EVENT.value:
        raise HTTPException(status_code=404, detail="Event not found")
    return event


def _owned_event(db: Session, event_id: int, user: User) -> Opportunity:
    event = _get_event(db, event_id)
    if event.provider_id != user.id:
        raise HTTPException(status_code=404, detail="Event not found")
    return event


@router.get("")
def list_events(
    db: Db,
    user: Annotated[User, Depends(require_roles(Role.TPO, Role.STUDENT))],
    status_filter: Literal["Draft", "Published"] | None = Query(default=None, alias="status"),
    upcoming_only: bool = False,
) -> list[dict[str, object]]:
    query = db.query(Opportunity).filter(Opportunity.opportunity_type == OpportunityType.EVENT.value)
    if _role(user) == Role.TPO.value:
        college_id = _tpo_college_id(db, user)
        tpo_owner_ids = db.query(TPOProfile.user_id).filter(TPOProfile.college_id == college_id)
        query = query.filter(
            (Opportunity.provider_id == user.id)
            | (~Opportunity.provider_id.in_(tpo_owner_ids) & Opportunity.is_published.is_(True))
        )
    else:
        college_id = _student_college_id(db, user)
        tpo_owner_ids = db.query(TPOProfile.user_id)
        query = query.filter(
            Opportunity.is_published.is_(True),
            ~Opportunity.provider_id.in_(tpo_owner_ids)
            | Opportunity.provider_id.in_(
                db.query(TPOProfile.user_id).filter(TPOProfile.college_id == college_id)
            ),
        )
    if status_filter:
        query = query.filter(Opportunity.is_published == (status_filter == "Published"))
    if upcoming_only:
        query = query.filter(Opportunity.starts_at >= datetime.now(timezone.utc))
    events = query.order_by(Opportunity.starts_at.asc(), Opportunity.id.asc()).all()
    return [_event_read(event) for event in events]


@router.post("", status_code=status.HTTP_201_CREATED)
def create_event(
    payload: EventPayload,
    db: Db,
    user: Annotated[User, Depends(require_roles(Role.TPO))],
) -> dict[str, object]:
    _tpo_college_id(db, user)
    starts_at = datetime.combine(payload.date, payload.time, tzinfo=timezone.utc)
    event = Opportunity(
        provider_id=user.id,
        opportunity_type=OpportunityType.EVENT.value,
        title=payload.title,
        description=payload.description,
        category=payload.type,
        location=payload.venue,
        starts_at=starts_at,
        tags=[],
        is_published=payload.status == "Published",
    )
    db.add(event)
    db.commit()
    db.refresh(event)
    return _event_read(event)


@router.get("/{event_id}")
def get_event(event_id: int, db: Db, user: CurrentUser) -> dict[str, object]:
    event = _get_event(db, event_id)
    if _role(user) == Role.TPO.value:
        _owned_event(db, event_id, user)
    elif not event.is_published:
        raise HTTPException(status_code=404, detail="Event not found")
    return _event_read(event)


@router.put("/{event_id}")
def update_event(
    event_id: int,
    payload: EventPayload,
    db: Db,
    user: Annotated[User, Depends(require_roles(Role.TPO))],
) -> dict[str, object]:
    event = _owned_event(db, event_id, user)
    event.title = payload.title
    event.description = payload.description
    event.category = payload.type
    event.location = payload.venue
    event.starts_at = datetime.combine(payload.date, payload.time, tzinfo=timezone.utc)
    event.is_published = payload.status == "Published"
    db.commit()
    db.refresh(event)
    return _event_read(event)


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(
    event_id: int,
    db: Db,
    user: Annotated[User, Depends(require_roles(Role.TPO))],
) -> None:
    event = _owned_event(db, event_id, user)
    db.delete(event)
    db.commit()


@router.post("/{event_id}/register", status_code=status.HTTP_201_CREATED)
def register_event(
    event_id: int,
    db: Db,
    user: Annotated[User, Depends(require_roles(Role.STUDENT))],
) -> dict[str, object]:
    event = _get_event(db, event_id)
    if not event.is_published:
        raise HTTPException(status_code=404, detail="Published event not found")
    if event.starts_at is not None:
        starts_at = event.starts_at
        if starts_at.tzinfo is None:
            starts_at = starts_at.replace(tzinfo=timezone.utc)
        if starts_at < datetime.now(timezone.utc):
            raise HTTPException(status_code=409, detail="This event has already taken place")
    existing = db.query(Participation).filter_by(
        student_id=user.id, opportunity_id=event.id
    ).first()
    if existing is not None:
        raise HTTPException(status_code=409, detail="You are already registered for this event")
    participation = Participation(
        student_id=user.id,
        opportunity_id=event.id,
        status="REGISTERED",
    )
    db.add(participation)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="You are already registered for this event") from None
    db.refresh(participation)
    return {"id": participation.id, "eventId": event.id, "status": participation.status}
