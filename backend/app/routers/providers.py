from datetime import datetime, timezone

from fastapi import APIRouter, Depends, File, HTTPException, Query, Response, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, require_roles
from app.database import get_db
from app.models.notification import Notification
from app.models.opportunity import Opportunity
from app.models import (
    College,
    PlatformSetting,
    Participation,
    Provider,
    ProviderOpportunity,
    ProviderVerificationHistory,
    StudentProfile,
    User,
)
from private_storage import (
    MAX_VERIFICATION_DOCUMENT_SIZE,
    delete_private_file,
    private_file_path,
    store_private_upload,
)
from app.schemas.providers import (
    AdminProviderDecision,
    AdminProviderStatusUpdate,
    ProviderDetailRead,
    ProviderOpportunityCreate,
    ProviderOpportunityRead,
    ProviderOpportunityUpdate,
    ProviderParticipantRead,
    ProviderParticipantUpdate,
    ProviderRead,
    ProviderRegistrationCreate,
    ProviderUpdate,
    ProviderVerificationHistoryRead,
)
from app.core.security import hash_password


router = APIRouter(prefix="/api/providers", tags=["providers"])
admin_router = APIRouter(prefix="/api/admin/providers", tags=["admin-providers"])

provider_user = Depends(require_roles("Provider"))
admin_user = Depends(require_roles("PLATFORM_ADMIN", "ADMIN"))


def _get_owned_provider(db: Session, user: User) -> Provider:
    if user.provider_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="No provider organization is linked to this account.",
        )
    provider = db.query(Provider).filter(Provider.id == user.provider_id).first()
    if provider is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Provider organization not found.",
        )
    return provider


def _latest_review_notes(db: Session, provider_id: int) -> str | None:
    entry = (
        db.query(ProviderVerificationHistory)
        .filter(ProviderVerificationHistory.provider_id == provider_id)
        .order_by(
            ProviderVerificationHistory.created_at.desc(),
            ProviderVerificationHistory.id.desc(),
        )
        .first()
    )
    return entry.notes if entry is not None else None


def _provider_history(db: Session, provider_id: int) -> list[ProviderVerificationHistoryRead]:
    rows = (
        db.query(ProviderVerificationHistory, User.full_name)
        .join(User, User.id == ProviderVerificationHistory.admin_user_id)
        .filter(ProviderVerificationHistory.provider_id == provider_id)
        .order_by(
            ProviderVerificationHistory.created_at.desc(),
            ProviderVerificationHistory.id.desc(),
        )
        .all()
    )
    return [
        ProviderVerificationHistoryRead(
            id=record.id,
            provider_id=record.provider_id,
            admin_user_id=record.admin_user_id,
            admin_name=admin_name,
            action=record.action,
            previous_status=record.previous_status,
            new_status=record.new_status,
            notes=record.notes,
            created_at=record.created_at,
        )
        for record, admin_name in rows
    ]


def _serialize_provider(db: Session, provider: Provider) -> ProviderRead:
    return ProviderRead(
        id=provider.id,
        organization_name=provider.organization_name,
        email=provider.email,
        phone=provider.phone,
        website=provider.website,
        provider_type=provider.provider_type,
        categories=list(provider.categories or []),
        address=provider.address,
        city=provider.city,
        state=provider.state,
        country=provider.country,
        description=provider.description,
        verification_document_file_name=provider.verification_document_file_name,
        verification_document_size_bytes=provider.verification_document_size_bytes,
        status=provider.status,
        created_at=provider.created_at,
        updated_at=provider.updated_at,
        latest_review_notes=_latest_review_notes(db, provider.id),
    )


def _serialize_provider_detail(db: Session, provider: Provider) -> ProviderDetailRead:
    history = _provider_history(db, provider.id)
    total_opps = (
        db.query(func.count(ProviderOpportunity.id))
        .filter(ProviderOpportunity.provider_id == provider.id)
        .scalar()
        or 0
    )
    published_opps = (
        db.query(func.count(ProviderOpportunity.id))
        .filter(
            ProviderOpportunity.provider_id == provider.id,
            ProviderOpportunity.status == "Published",
        )
        .scalar()
        or 0
    )
    return ProviderDetailRead(
        id=provider.id,
        organization_name=provider.organization_name,
        email=provider.email,
        phone=provider.phone,
        website=provider.website,
        provider_type=provider.provider_type,
        categories=list(provider.categories or []),
        address=provider.address,
        city=provider.city,
        state=provider.state,
        country=provider.country,
        description=provider.description,
        verification_document_file_name=provider.verification_document_file_name,
        verification_document_size_bytes=provider.verification_document_size_bytes,
        status=provider.status,
        created_at=provider.created_at,
        updated_at=provider.updated_at,
        latest_review_notes=history[0].notes if history else None,
        verification_history=history,
        opportunities_count=total_opps,
        published_opportunities_count=published_opps,
    )


def _private_document_response(provider: Provider) -> FileResponse:
    storage_key = provider.verification_document_storage_key
    file_name = provider.verification_document_file_name
    content_type = provider.verification_document_content_type
    if not storage_key or not file_name or not content_type:
        raise HTTPException(status_code=404, detail="Verification document not found")
    try:
        path = private_file_path(storage_key)
    except ValueError:
        raise HTTPException(status_code=404, detail="Verification document not found") from None
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Verification document not found")
    response = FileResponse(
        path,
        media_type=content_type,
        filename=file_name,
        content_disposition_type="attachment",
    )
    response.headers["Cache-Control"] = "private, no-store"
    response.headers["X-Content-Type-Options"] = "nosniff"
    return response


def _serialize_opportunity(
    opportunity: ProviderOpportunity, provider_name: str, participants_count: int
) -> ProviderOpportunityRead:
    return ProviderOpportunityRead(
        id=opportunity.id,
        provider_id=opportunity.provider_id,
        provider_name=provider_name,
        created_by_user_id=opportunity.created_by_user_id,
        title=opportunity.title,
        category=opportunity.category,
        location=opportunity.location,
        mode=opportunity.mode,
        description=opportunity.description,
        eligibility=opportunity.eligibility,
        deadline=opportunity.deadline,
        status=opportunity.status,
        participants_count=participants_count,
        created_at=opportunity.created_at,
        updated_at=opportunity.updated_at,
    )


def _participant_status(part: Participation) -> str:
    if part.status in ("COMPLETED", "CANCELLED"):
        return part.status.title()
    return "Attended" if part.attendance == "PRESENT" else "Registered"


def _sync_listing(item: ProviderOpportunity, approved: bool) -> None:
    if item.listing is None:
        item.listing = Opportunity(provider_id=item.created_by_user_id, opportunity_type="TRAINING")
    listing = item.listing
    listing.title = item.title
    listing.description = item.description
    listing.location = item.location
    listing.category = item.category
    listing.tags = [item.mode]
    listing.registration_deadline = (
        datetime.combine(item.deadline, datetime.max.time(), tzinfo=timezone.utc) if item.deadline else None
    )
    listing.is_published = approved and item.status == "Published"


def _participant_counts_map(db: Session, opportunity_ids: list[int]) -> dict[int, int]:
    if not opportunity_ids:
        return {}
    rows = (
        db.query(Participation.opportunity_id, func.count(Participation.id))
        .filter(
            Participation.opportunity_id.in_(opportunity_ids),
        )
        .group_by(Participation.opportunity_id)
        .all()
    )
    return {opp_id: count for opp_id, count in rows}


def _require_approved_provider(db: Session, user: User) -> Provider:
    provider = _get_owned_provider(db, user)
    if provider.status != "APPROVED":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Only approved active providers can manage opportunities (current status: {provider.status}).",
        )
    return provider


def _resolve_permitted_category(provider: Provider, requested_category: str) -> str:
    permitted = list(provider.categories or [])
    lookup = {item.strip().lower(): item.strip() for item in permitted if item.strip()}
    normalized = requested_category.strip().lower()
    if normalized not in lookup:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=(
                f"Category '{requested_category}' is not permitted for your provider profile. "
                f"Permitted categories: {', '.join(permitted) or 'None'}"
            ),
        )
    return lookup[normalized]


def _notify_admins(db: Session, *, provider: Provider, title: str, message: str) -> None:
    admin_ids = [
        row[0]
        for row in db.query(User.id)
        .filter(User.role.in_(["PLATFORM_ADMIN", "ADMIN"]), User.is_active.is_(True))
        .all()
    ]
    for admin_id in admin_ids:
        db.add(Notification(
            recipient_id=admin_id,
            title=title,
            message=message,
            notification_type="provider_verification",
            link_type="provider",
            link_id=provider.id,
        ))


def _notify_provider_users(db: Session, *, provider: Provider, title: str, message: str) -> None:
    user_ids = [
        row[0]
        for row in db.query(User.id)
        .filter(User.id == provider.owner_user_id, User.role == "PROVIDER")
        .all()
    ]
    for uid in user_ids:
        db.add(Notification(
            recipient_id=uid,
            title=title,
            message=message,
            notification_type="provider_verification",
            link_type="provider",
            link_id=provider.id,
        ))


@router.post(
    "/register",
    response_model=ProviderRead,
    status_code=status.HTTP_201_CREATED,
)
def register_provider(
    payload: ProviderRegistrationCreate,
    db: Session = Depends(get_db),
) -> ProviderRead:
    settings = db.get(PlatformSetting, 1)
    if settings and len(payload.password) < settings.minimum_password_length:
        raise HTTPException(422, f"Password must contain at least {settings.minimum_password_length} characters.")
    org_email = str(payload.email).strip().lower()
    login_email = str(payload.contact_email or payload.email).strip().lower()

    if db.query(Provider.id).filter(func.lower(Provider.email) == org_email).first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A provider organization with this email is already registered.",
        )
    if db.query(User.id).filter(func.lower(User.email) == login_email).first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this login email already exists.",
        )

    provider = Provider(
        organization_name=payload.organization_name,
        email=org_email,
        phone=payload.phone,
        website=payload.website,
        provider_type=payload.provider_type,
        categories=payload.categories,
        address=payload.address,
        city=payload.city,
        state=payload.state,
        country=payload.country,
        description=payload.description,
        status="PENDING",
    )

    user = User(
        full_name=payload.full_name,
        email=login_email,
        phone=payload.phone,
        role="PROVIDER",
        password_hash=hash_password(payload.password),
        account_status="ACTIVE",
        is_active=True,
        email_verified=False,
    )
    db.add(user)
    db.flush()
    provider.owner_user_id = user.id
    db.add(provider)
    db.flush()

    _notify_admins(
        db,
        provider=provider,
        title="New Provider Registration",
        message=f"{provider.organization_name} ({provider.provider_type}) registered and is awaiting verification.",
    )
    db.commit()
    db.refresh(provider)
    return _serialize_provider(db, provider)


@router.get("/me", response_model=ProviderDetailRead)
def get_my_provider(
    db: Session = Depends(get_db),
    user: User = provider_user,
) -> ProviderDetailRead:
    provider = _get_owned_provider(db, user)
    return _serialize_provider_detail(db, provider)


@router.patch("/me", response_model=ProviderDetailRead)
def update_my_provider(
    payload: ProviderUpdate,
    db: Session = Depends(get_db),
    user: User = provider_user,
) -> ProviderDetailRead:
    provider = (
        db.query(Provider)
        .filter(Provider.id == user.provider_id)
        .with_for_update()
        .first()
    )
    if provider is None:
        raise HTTPException(status_code=404, detail="Provider organization not found.")

    if provider.status in {"REJECTED", "SUSPENDED", "DISABLED"}:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Profile edits are locked while provider status is {provider.status}.",
        )

    is_approved = provider.status == "APPROVED"
    if is_approved and (
        payload.organization_name is not None
        or payload.provider_type is not None
        or payload.categories is not None
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Approved providers cannot alter organization name, provider type, or permitted categories without administrator review.",
        )

    if not is_approved:
        if payload.organization_name is not None:
            provider.organization_name = payload.organization_name
        if payload.provider_type is not None:
            provider.provider_type = payload.provider_type
        if payload.categories is not None:
            provider.categories = payload.categories

    if payload.phone is not None:
        provider.phone = payload.phone
    if payload.website is not None or "website" in payload.model_fields_set:
        provider.website = payload.website
    if payload.address is not None:
        provider.address = payload.address
    if payload.city is not None or "city" in payload.model_fields_set:
        provider.city = payload.city
    if payload.state is not None or "state" in payload.model_fields_set:
        provider.state = payload.state
    if payload.country is not None or "country" in payload.model_fields_set:
        provider.country = payload.country
    if payload.description is not None or "description" in payload.model_fields_set:
        provider.description = payload.description

    if payload.resubmit and provider.status == "NEEDS_CORRECTION":
        provider.status = "PENDING"
        _notify_admins(
            db,
            provider=provider,
            title="Provider Resubmitted Verification",
            message=f"{provider.organization_name} updated details and resubmitted for verification.",
        )

    db.commit()
    db.refresh(provider)
    return _serialize_provider_detail(db, provider)


@router.put("/me/verification-document", response_model=ProviderDetailRead)
async def upload_verification_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = provider_user,
) -> ProviderDetailRead:
    provider = _get_owned_provider(db, user)
    if provider.status not in {"PENDING", "NEEDS_CORRECTION", "APPROVED"}:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Cannot upload verification documents while status is {provider.status}.",
        )

    content = await file.read(MAX_VERIFICATION_DOCUMENT_SIZE + 1)
    if not content:
        raise HTTPException(status_code=400, detail="Verification document cannot be empty.")
    try:
        stored = store_private_upload(
            content=content,
            file_name=file.filename or "verification.pdf",
            content_type=file.content_type or "application/pdf",
            kind="verification",
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    previous_key = provider.verification_document_storage_key
    provider.verification_document_storage_key = stored.storage_key
    provider.verification_document_file_name = stored.file_name
    provider.verification_document_content_type = stored.content_type
    provider.verification_document_size_bytes = stored.size_bytes
    db.commit()
    db.refresh(provider)

    if previous_key and previous_key != stored.storage_key:
        delete_private_file(previous_key)

    return _serialize_provider_detail(db, provider)


@router.get("/me/verification-document")
def download_my_verification_document(
    db: Session = Depends(get_db),
    user: User = provider_user,
) -> FileResponse:
    provider = _get_owned_provider(db, user)
    return _private_document_response(provider)


@router.get("/me/opportunities", response_model=list[ProviderOpportunityRead])
def list_my_opportunities(
    response: Response,
    search: str | None = Query(default=None, min_length=1, max_length=200),
    status_filter: str | None = Query(
        default=None, alias="status", pattern="^(Draft|Published|Closed)$"
    ),
    category: str | None = Query(default=None, min_length=1, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, alias="pageSize", ge=1, le=100),
    db: Session = Depends(get_db),
    user: User = provider_user,
) -> list[ProviderOpportunityRead]:
    provider = _get_owned_provider(db, user)
    query = db.query(ProviderOpportunity).filter(
        ProviderOpportunity.provider_id == provider.id
    )
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                ProviderOpportunity.title.ilike(term),
                ProviderOpportunity.category.ilike(term),
                ProviderOpportunity.location.ilike(term),
            )
        )
    if status_filter:
        query = query.filter(ProviderOpportunity.status == status_filter)
    if category:
        query = query.filter(func.lower(ProviderOpportunity.category) == category.strip().lower())

    total = query.count()
    response.headers["X-Total-Count"] = str(total)
    response.headers["X-Page"] = str(page)
    response.headers["X-Page-Size"] = str(page_size)

    rows = (
        query.order_by(ProviderOpportunity.created_at.desc(), ProviderOpportunity.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    counts = _participant_counts_map(db, [row.id for row in rows])
    return [
        _serialize_opportunity(row, provider.organization_name, counts.get(row.id, 0))
        for row in rows
    ]


@router.post(
    "/me/opportunities",
    response_model=ProviderOpportunityRead,
    status_code=status.HTTP_201_CREATED,
)
def create_provider_opportunity(
    payload: ProviderOpportunityCreate,
    db: Session = Depends(get_db),
    user: User = provider_user,
) -> ProviderOpportunityRead:
    provider = _require_approved_provider(db, user)
    permitted_category = _resolve_permitted_category(provider, payload.category)

    opportunity = ProviderOpportunity(
        provider_id=provider.id,
        created_by_user_id=user.id,
        title=payload.title,
        category=permitted_category,
        location=payload.location,
        mode=payload.mode,
        description=payload.description,
        eligibility=payload.eligibility,
        deadline=payload.deadline,
        status=payload.status,
    )
    _sync_listing(opportunity, True)
    db.add(opportunity)
    db.commit()
    db.refresh(opportunity)
    return _serialize_opportunity(opportunity, provider.organization_name, 0)


@router.patch("/me/opportunities/{opportunity_id}", response_model=ProviderOpportunityRead)
def update_provider_opportunity(
    opportunity_id: int,
    payload: ProviderOpportunityUpdate,
    db: Session = Depends(get_db),
    user: User = provider_user,
) -> ProviderOpportunityRead:
    provider = _require_approved_provider(db, user)
    opportunity = (
        db.query(ProviderOpportunity)
        .filter(
            ProviderOpportunity.id == opportunity_id,
            ProviderOpportunity.provider_id == provider.id,
        )
        .first()
    )
    if opportunity is None:
        raise HTTPException(status_code=404, detail="Opportunity not found for this provider.")

    if payload.title is not None:
        opportunity.title = payload.title
    if payload.category is not None:
        opportunity.category = _resolve_permitted_category(provider, payload.category)
    if payload.location is not None or "location" in payload.model_fields_set:
        opportunity.location = payload.location
    if payload.mode is not None:
        opportunity.mode = payload.mode
    if payload.description is not None:
        opportunity.description = payload.description
    if payload.eligibility is not None or "eligibility" in payload.model_fields_set:
        opportunity.eligibility = payload.eligibility
    if payload.deadline is not None or "deadline" in payload.model_fields_set:
        opportunity.deadline = payload.deadline
    if payload.status is not None:
        opportunity.status = payload.status

    _sync_listing(opportunity, True)
    db.commit()
    db.refresh(opportunity)
    counts = _participant_counts_map(db, [opportunity.id])
    return _serialize_opportunity(
        opportunity, provider.organization_name, counts.get(opportunity.id, 0)
    )


@router.delete("/me/opportunities/{opportunity_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_provider_opportunity(
    opportunity_id: int,
    db: Session = Depends(get_db),
    user: User = provider_user,
) -> Response:
    provider = _require_approved_provider(db, user)
    opportunity = (
        db.query(ProviderOpportunity)
        .filter(
            ProviderOpportunity.id == opportunity_id,
            ProviderOpportunity.provider_id == provider.id,
        )
        .first()
    )
    if opportunity is None:
        raise HTTPException(status_code=404, detail="Opportunity not found for this provider.")

    has_participants = (
        db.query(Participation.id)
        .filter(
            Participation.opportunity_id == opportunity.id,
        )
        .first()
        is not None
    )
    if has_participants:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot delete an opportunity with registered participants. Close it instead.",
        )

    db.delete(opportunity.listing)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/me/participants", response_model=list[ProviderParticipantRead])
def list_provider_participants(
    opportunity_id: int | None = Query(default=None, gt=0, alias="opportunityId"),
    db: Session = Depends(get_db),
    user: User = provider_user,
) -> list[ProviderParticipantRead]:
    provider = _get_owned_provider(db, user)
    query = (
        db.query(Participation, ProviderOpportunity, User, StudentProfile.branch, College.college_name)
        .join(
            ProviderOpportunity,
            (Participation.opportunity_id == ProviderOpportunity.id),
        )
        .join(User, User.id == Participation.student_id)
        .outerjoin(StudentProfile, StudentProfile.user_id == User.id)
        .outerjoin(College, College.id == StudentProfile.college_id)
        .filter(ProviderOpportunity.provider_id == provider.id)
    )
    if opportunity_id is not None:
        query = query.filter(ProviderOpportunity.id == opportunity_id)

    rows = query.order_by(Participation.registered_at.desc(), Participation.id.desc()).all()
    return [
        ProviderParticipantRead(
            id=part.id,
            opportunity_id=opp.id,
            opportunity_title=opp.title,
            student_id=student.id,
            student_name=student.full_name,
            student_email=student.email,
            student_branch=branch,
            college_name=college_name,
            status=_participant_status(part),
            attended=part.attendance == "PRESENT",
            registered_at=part.registered_at,
            completed_at=part.updated_at if part.status == "COMPLETED" else None,
            certificate_reference=part.certificate_reference,
        )
        for part, opp, student, branch, college_name in rows
    ]


@router.patch("/me/participations/{participation_id}", response_model=ProviderParticipantRead)
def update_provider_participant(
    participation_id: int,
    payload: ProviderParticipantUpdate,
    db: Session = Depends(get_db),
    user: User = provider_user,
) -> ProviderParticipantRead:
    provider = _require_approved_provider(db, user)
    row = (
        db.query(Participation, ProviderOpportunity, User, StudentProfile.branch, College.college_name)
        .join(
            ProviderOpportunity,
            (Participation.opportunity_id == ProviderOpportunity.id),
        )
        .join(User, User.id == Participation.student_id)
        .outerjoin(StudentProfile, StudentProfile.user_id == User.id)
        .outerjoin(College, College.id == StudentProfile.college_id)
        .filter(
            Participation.id == participation_id,
            ProviderOpportunity.provider_id == provider.id,
        )
        .first()
    )
    if row is None:
        raise HTTPException(
            status_code=404,
            detail="Participant record not found for this provider.",
        )

    part, opp, student, branch, college_name = row
    if payload.status is not None:
        part.status = "REGISTERED" if payload.status == "Attended" else payload.status.upper()
        part.progress = 100 if payload.status == "Completed" else 0
        part.attendance = "PRESENT" if payload.status in ("Completed", "Attended") else None
    if payload.attended is not None:
        part.attendance = "PRESENT" if payload.attended else "ABSENT"
    if (
        payload.certificate_reference is not None
        or "certificate_reference" in payload.model_fields_set
    ):
        part.certificate_reference = payload.certificate_reference

    db.commit()
    db.refresh(part)
    return ProviderParticipantRead(
        id=part.id,
        opportunity_id=opp.id,
        opportunity_title=opp.title,
        student_id=student.id,
        student_name=student.full_name,
        student_email=student.email,
        student_branch=branch,
        college_name=college_name,
        status=_participant_status(part),
        attended=part.attendance == "PRESENT",
        registered_at=part.registered_at,
        completed_at=part.updated_at if part.status == "COMPLETED" else None,
        certificate_reference=part.certificate_reference,
    )


@router.get("/opportunities", response_model=list[ProviderOpportunityRead])
def list_published_provider_opportunities(
    response: Response,
    search: str | None = Query(default=None, min_length=1, max_length=200),
    category: str | None = Query(default=None, min_length=1, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, alias="pageSize", ge=1, le=100),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[ProviderOpportunityRead]:
    query = (
        db.query(ProviderOpportunity, Provider.organization_name)
        .join(Provider, Provider.id == ProviderOpportunity.provider_id)
        .filter(
            Provider.status == "APPROVED",
            ProviderOpportunity.status == "Published",
        )
    )
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                ProviderOpportunity.title.ilike(term),
                Provider.organization_name.ilike(term),
                ProviderOpportunity.category.ilike(term),
            )
        )
    if category:
        query = query.filter(func.lower(ProviderOpportunity.category) == category.strip().lower())

    total = query.count()
    response.headers["X-Total-Count"] = str(total)
    response.headers["X-Page"] = str(page)
    response.headers["X-Page-Size"] = str(page_size)

    rows = (
        query.order_by(ProviderOpportunity.created_at.desc(), ProviderOpportunity.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    counts = _participant_counts_map(db, [opp.id for opp, _ in rows])
    registrations = {
        part.opportunity_id: _participant_status(part)
        for part in db.query(Participation).filter(
            Participation.student_id == user.id,
            Participation.opportunity_id.in_([opp.id for opp, _ in rows]),
        )
    }
    results = []
    for opp, org_name in rows:
        item = _serialize_opportunity(opp, org_name, counts.get(opp.id, 0))
        item.participation_status = registrations.get(opp.id)
        results.append(item)
    return results


@admin_router.get("", response_model=list[ProviderRead])
def admin_list_providers(
    response: Response,
    search: str | None = Query(default=None, min_length=1, max_length=200),
    status_filter: str | None = Query(
        default=None,
        alias="status",
        pattern="^(PENDING|APPROVED|REJECTED|NEEDS_CORRECTION|SUSPENDED|DISABLED)$",
    ),
    provider_type: str | None = Query(default=None, alias="providerType", max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, alias="pageSize", ge=1, le=100),
    db: Session = Depends(get_db),
    admin: User = admin_user,
) -> list[ProviderRead]:
    query = db.query(Provider)
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Provider.organization_name.ilike(term),
                Provider.email.ilike(term),
                Provider.provider_type.ilike(term),
                Provider.city.ilike(term),
            )
        )
    if status_filter:
        query = query.filter(Provider.status == status_filter)
    if provider_type:
        query = query.filter(func.lower(Provider.provider_type) == provider_type.strip().lower())

    total = query.count()
    response.headers["X-Total-Count"] = str(total)
    response.headers["X-Page"] = str(page)
    response.headers["X-Page-Size"] = str(page_size)

    rows = (
        query.order_by(Provider.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return [_serialize_provider(db, row) for row in rows]


@admin_router.get("/{provider_id}", response_model=ProviderDetailRead)
def admin_get_provider(
    provider_id: int,
    db: Session = Depends(get_db),
    admin: User = admin_user,
) -> ProviderDetailRead:
    provider = db.query(Provider).filter(Provider.id == provider_id).first()
    if provider is None:
        raise HTTPException(status_code=404, detail="Provider not found")
    return _serialize_provider_detail(db, provider)


@admin_router.get("/{provider_id}/verification-document")
def admin_get_provider_verification_document(
    provider_id: int,
    db: Session = Depends(get_db),
    admin: User = admin_user,
) -> FileResponse:
    provider = db.query(Provider).filter(Provider.id == provider_id).first()
    if provider is None:
        raise HTTPException(status_code=404, detail="Provider not found")
    return _private_document_response(provider)


def _apply_provider_status_change(
    *,
    db: Session,
    provider_id: int,
    admin: User,
    action: str,
    new_status: str,
    notes: str | None,
    allowed_from: set[str] | None = None,
) -> ProviderDetailRead:
    provider = (
        db.query(Provider)
        .filter(Provider.id == provider_id)
        .with_for_update()
        .first()
    )
    if provider is None:
        raise HTTPException(status_code=404, detail="Provider not found")

    previous_status = provider.status
    if allowed_from is not None and previous_status not in allowed_from:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Cannot perform '{action}' when provider status is {previous_status}.",
        )

    provider.status = new_status
    linked_users = (
        db.query(User)
        .filter(User.id == provider.owner_user_id, User.role == "PROVIDER")
        .with_for_update()
        .all()
    )
    for item in db.query(ProviderOpportunity).filter_by(provider_id=provider.id):
        _sync_listing(item, new_status == "APPROVED")
    for usr in linked_users:
        usr.provider_approved = new_status == "APPROVED"
        if new_status == "DISABLED":
            usr.is_active = False
            usr.token_version += 1
        elif previous_status == "DISABLED" and new_status in {"APPROVED", "PENDING", "NEEDS_CORRECTION"}:
            usr.is_active = True

    db.add(
        ProviderVerificationHistory(
            provider_id=provider.id,
            admin_user_id=admin.id,
            action=action,
            previous_status=previous_status,
            new_status=new_status,
            notes=notes,
        )
    )
    _notify_provider_users(
        db,
        provider=provider,
        title=f"Provider Verification: {new_status}",
        message=notes or f"Your provider status was updated to {new_status}.",
    )
    db.commit()
    db.refresh(provider)
    return _serialize_provider_detail(db, provider)


@admin_router.post("/{provider_id}/approve", response_model=ProviderDetailRead)
def admin_approve_provider(
    provider_id: int,
    payload: AdminProviderDecision | None = None,
    db: Session = Depends(get_db),
    admin: User = admin_user,
) -> ProviderDetailRead:
    notes = payload.notes if payload else None
    return _apply_provider_status_change(
        db=db,
        provider_id=provider_id,
        admin=admin,
        action="Approve",
        new_status="APPROVED",
        notes=notes,
        allowed_from={"PENDING", "NEEDS_CORRECTION", "REJECTED", "SUSPENDED"},
    )


@admin_router.post("/{provider_id}/reject", response_model=ProviderDetailRead)
def admin_reject_provider(
    provider_id: int,
    payload: AdminProviderDecision,
    db: Session = Depends(get_db),
    admin: User = admin_user,
) -> ProviderDetailRead:
    notes = (payload.notes or "").strip()
    if not notes:
        raise HTTPException(status_code=422, detail="Rejection reason is required.")
    return _apply_provider_status_change(
        db=db,
        provider_id=provider_id,
        admin=admin,
        action="Reject",
        new_status="REJECTED",
        notes=notes,
        allowed_from={"PENDING", "NEEDS_CORRECTION", "APPROVED", "SUSPENDED"},
    )


@admin_router.post("/{provider_id}/request-corrections", response_model=ProviderDetailRead)
def admin_request_provider_corrections(
    provider_id: int,
    payload: AdminProviderDecision,
    db: Session = Depends(get_db),
    admin: User = admin_user,
) -> ProviderDetailRead:
    notes = (payload.notes or "").strip()
    if not notes:
        raise HTTPException(status_code=422, detail="Correction instructions are required.")
    return _apply_provider_status_change(
        db=db,
        provider_id=provider_id,
        admin=admin,
        action="Request Corrections",
        new_status="NEEDS_CORRECTION",
        notes=notes,
        allowed_from={"PENDING", "APPROVED", "REJECTED", "SUSPENDED"},
    )


@admin_router.patch("/{provider_id}/status", response_model=ProviderDetailRead)
def admin_update_provider_status(
    provider_id: int,
    payload: AdminProviderStatusUpdate,
    db: Session = Depends(get_db),
    admin: User = admin_user,
) -> ProviderDetailRead:
    notes = payload.notes.strip() if payload.notes else None
    if payload.status in {"REJECTED", "NEEDS_CORRECTION", "SUSPENDED", "DISABLED"} and not notes:
        raise HTTPException(
            status_code=422,
            detail=f"Notes/reason are required when setting provider status to {payload.status}.",
        )
    return _apply_provider_status_change(
        db=db,
        provider_id=provider_id,
        admin=admin,
        action=f"Status Change ({payload.status})",
        new_status=payload.status,
        notes=notes,
    )
