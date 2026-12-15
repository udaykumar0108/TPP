from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from app.auth import get_current_user, require_roles
from app.database import get_db
from app.models import (
    Opportunity,
    Participation,
    ParticipationStatus,
    Role,
    User,
    utc_now,
)
from app.schemas import (
    AttendanceUpdate,
    CertificateUpdate,
    ParticipationRead,
    ParticipationStatusUpdate,
    Page,
    ProgressUpdate,
)
from app.services import notify


router = APIRouter(tags=["Module 23 - Participation"])
Db = Annotated[Session, Depends(get_db)]
CurrentUser = Annotated[User, Depends(get_current_user)]


def _participant_with_opportunity(db: Session, participation_id: int) -> Participation:
    participation = (
        db.query(Participation)
        .options(joinedload(Participation.opportunity))
        .filter(Participation.id == participation_id)
        .first()
    )
    if participation is None:
        raise HTTPException(status_code=404, detail="Participation not found")
    return participation


def _provider_owned_participation(db: Session, participation_id: int, user: User) -> Participation:
    participation = _participant_with_opportunity(db, participation_id)
    if user.role != Role.ADMIN.value and participation.opportunity.provider_id != user.id:
        raise HTTPException(status_code=404, detail="Participation not found")
    return participation


@router.get("/api/students/me/participations", response_model=Page[ParticipationRead])
def my_participations(
    db: Db,
    user: Annotated[User, Depends(require_roles(Role.STUDENT))],
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
):
    query = (
        db.query(Participation)
        .options(joinedload(Participation.opportunity))
        .filter(Participation.student_id == user.id)
    )
    total = query.count()
    items = (
        query.order_by(Participation.registered_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return {"items": items, "page": page, "page_size": page_size, "total": total}


@router.get("/api/providers/me/participants", response_model=dict)
def provider_participants(
    db: Db,
    user: Annotated[User, Depends(require_roles(Role.PROVIDER, Role.ADMIN))],
    opportunity_id: int | None = None,
    status_filter: ParticipationStatus | None = Query(default=None, alias="status"),
    search: str | None = Query(default=None, max_length=200),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
):
    if user.role == Role.PROVIDER.value and not user.provider_approved:
        raise HTTPException(status_code=403, detail="Provider approval is required to manage participants")
    query = (
        db.query(Participation)
        .join(Opportunity)
        .join(User, Participation.student_id == User.id)
        .options(joinedload(Participation.opportunity), joinedload(Participation.student))
    )
    if user.role != Role.ADMIN.value:
        query = query.filter(Opportunity.provider_id == user.id)
    if opportunity_id:
        query = query.filter(Participation.opportunity_id == opportunity_id)
    if status_filter:
        query = query.filter(Participation.status == status_filter.value)
    if search:
        needle = f"%{search}%"
        query = query.filter(or_(User.email.ilike(needle), Opportunity.title.ilike(needle)))
    total = query.count()
    records = (
        query.order_by(Participation.registered_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    items = [
        {
            "id": item.id,
            "student_id": item.student_id,
            "student_email": item.student.email,
            "opportunity_id": item.opportunity_id,
            "opportunity_title": item.opportunity.title,
            "opportunity_type": item.opportunity.opportunity_type,
            "status": item.status,
            "attendance": item.attendance,
            "progress": item.progress,
            "certificate_reference": item.certificate_reference,
            "registered_at": item.registered_at,
        }
        for item in records
    ]
    return {"items": items, "page": page, "page_size": page_size, "total": total}


@router.patch("/api/participations/{participation_id}/status", response_model=ParticipationRead)
def update_participation_status(
    participation_id: int,
    payload: ParticipationStatusUpdate,
    db: Db,
    user: Annotated[User, Depends(require_roles(Role.PROVIDER, Role.ADMIN))],
):
    if user.role == Role.PROVIDER.value and not user.provider_approved:
        raise HTTPException(status_code=403, detail="Provider approval is required to manage participants")
    participation = _provider_owned_participation(db, participation_id, user)
    if participation.status != ParticipationStatus.PENDING.value:
        raise HTTPException(status_code=409, detail="Only pending registrations can be reviewed")
    if payload.status not in {ParticipationStatus.APPROVED, ParticipationStatus.REJECTED}:
        raise HTTPException(status_code=422, detail="Status must be APPROVED or REJECTED")
    participation.status = payload.status.value
    notify(
        db,
        participation.student_id,
        "Participation status updated",
        f"Your registration for {participation.opportunity.title} was {payload.status.value.lower()}.",
        "PARTICIPATION_STATUS",
        "opportunity",
        participation.opportunity_id,
    )
    db.commit()
    return _participant_with_opportunity(db, participation_id)


@router.post("/api/participations/{participation_id}/cancel", response_model=ParticipationRead)
def cancel_participation(participation_id: int, db: Db, user: CurrentUser):
    participation = _participant_with_opportunity(db, participation_id)
    if user.role != Role.STUDENT.value or participation.student_id != user.id:
        raise HTTPException(status_code=404, detail="Participation not found")
    if participation.status not in {
        ParticipationStatus.PENDING.value,
        ParticipationStatus.REGISTERED.value,
        ParticipationStatus.APPROVED.value,
    }:
        raise HTTPException(status_code=409, detail="This participation can no longer be cancelled")
    participation.status = ParticipationStatus.CANCELLED.value
    notify(
        db,
        participation.opportunity.provider_id,
        "Participant cancelled",
        "A student cancelled an opportunity registration.",
        "PARTICIPATION_CANCELLED",
        "participation",
        participation.id,
    )
    db.commit()
    return _participant_with_opportunity(db, participation_id)


@router.post("/api/participations/{participation_id}/attendance", response_model=ParticipationRead)
def update_attendance(
    participation_id: int,
    payload: AttendanceUpdate,
    db: Db,
    user: Annotated[User, Depends(require_roles(Role.PROVIDER, Role.ADMIN))],
):
    if user.role == Role.PROVIDER.value and not user.provider_approved:
        raise HTTPException(status_code=403, detail="Provider approval is required to manage participants")
    participation = _provider_owned_participation(db, participation_id, user)
    if participation.status not in {
        ParticipationStatus.REGISTERED.value,
        ParticipationStatus.APPROVED.value,
    }:
        raise HTTPException(status_code=409, detail="Attendance can only be recorded for active participants")
    participation.attendance = payload.attendance.value
    notify(
        db,
        participation.student_id,
        "Attendance recorded",
        f"Your attendance for {participation.opportunity.title} was recorded.",
        "ATTENDANCE_RECORDED",
        "opportunity",
        participation.opportunity_id,
    )
    db.commit()
    return _participant_with_opportunity(db, participation_id)


@router.patch("/api/participations/{participation_id}/progress", response_model=ParticipationRead)
def update_progress(
    participation_id: int,
    payload: ProgressUpdate,
    db: Db,
    user: Annotated[User, Depends(require_roles(Role.PROVIDER, Role.ADMIN))],
):
    if user.role == Role.PROVIDER.value and not user.provider_approved:
        raise HTTPException(status_code=403, detail="Provider approval is required to manage participants")
    participation = _provider_owned_participation(db, participation_id, user)
    if participation.status not in {
        ParticipationStatus.REGISTERED.value,
        ParticipationStatus.APPROVED.value,
    }:
        raise HTTPException(status_code=409, detail="Progress can only be updated for active participants")
    participation.progress = payload.progress
    db.commit()
    return _participant_with_opportunity(db, participation_id)


@router.post("/api/participations/{participation_id}/complete", response_model=ParticipationRead)
def complete_participation(
    participation_id: int,
    db: Db,
    user: Annotated[User, Depends(require_roles(Role.PROVIDER, Role.ADMIN))],
    payload: CertificateUpdate | None = None,
):
    if user.role == Role.PROVIDER.value and not user.provider_approved:
        raise HTTPException(status_code=403, detail="Provider approval is required to manage participants")
    participation = _provider_owned_participation(db, participation_id, user)
    if participation.status not in {
        ParticipationStatus.REGISTERED.value,
        ParticipationStatus.APPROVED.value,
    }:
        raise HTTPException(status_code=409, detail="Only active participants can be marked complete")
    participation.status = ParticipationStatus.COMPLETED.value
    participation.progress = 100
    participation.updated_at = utc_now()
    if payload is not None:
        participation.certificate_reference = payload.certificate_reference
    notify(
        db,
        participation.student_id,
        "Program completed",
        f"You completed {participation.opportunity.title}.",
        "PARTICIPATION_COMPLETED",
        "opportunity",
        participation.opportunity_id,
    )
    db.commit()
    return _participant_with_opportunity(db, participation_id)
