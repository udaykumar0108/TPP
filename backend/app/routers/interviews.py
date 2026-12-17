from datetime import datetime, timezone
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, ConfigDict, Field, model_validator
from pydantic.alias_generators import to_camel
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth import require_roles
from app.database import get_db
from app.models import (
    Application,
    HRProfile,
    Interview,
    InterviewDetails,
    Job,
    Role,
    Student,
    TPOProfile,
    User,
)


router = APIRouter(prefix="/api/interviews", tags=["Interviews"])
Db = Annotated[Session, Depends(get_db)]
InterviewViewer = Annotated[
    User, Depends(require_roles(Role.HR, Role.TPO, Role.STUDENT))
]
InterviewManager = Annotated[User, Depends(require_roles(Role.HR, Role.TPO))]
InterviewMode = Literal["Online", "Offline", "Phone"]


class InterviewCreate(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    application_id: int = Field(gt=0)
    round_name: str = Field(min_length=1, max_length=150)
    starts_at: datetime
    ends_at: datetime | None = None
    mode: InterviewMode
    meeting_details: str | None = Field(default=None, max_length=2048)
    interviewer: str | None = Field(default=None, max_length=200)
    notes: str | None = Field(default=None, max_length=5000)

    @model_validator(mode="after")
    def validate_time_range(self):
        if self.ends_at is not None and _database_time(self.ends_at) <= _database_time(self.starts_at):
            raise ValueError("Interview end time must be after start time")
        return self


class InterviewUpdate(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    round_name: str | None = Field(default=None, min_length=1, max_length=150)
    starts_at: datetime | None = None
    ends_at: datetime | None = None
    mode: InterviewMode | None = None
    meeting_details: str | None = Field(default=None, max_length=2048)
    interviewer: str | None = Field(default=None, max_length=200)
    notes: str | None = Field(default=None, max_length=5000)


def _database_time(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value
    return value.astimezone(timezone.utc).replace(tzinfo=None)


def _response_time(value: datetime | None) -> datetime | None:
    if value is None:
        return None
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


def _application_context(db: Session, application_id: int):
    return (
        db.query(Application, Student, Job)
        .join(Student, Application.student_id == Student.id)
        .join(Job, Application.job_id == Job.id)
        .filter(Application.id == application_id)
        .first()
    )


def _ensure_access(
    db: Session,
    user: User,
    application: Application,
    student: Student,
    job: Job,
) -> None:
    if user.role == Role.STUDENT.value:
        if student.email.casefold() != user.email.casefold():
            raise HTTPException(status_code=404, detail="Interview not found")
        return
    if user.role == Role.TPO.value:
        profile = db.query(TPOProfile).filter_by(user_id=user.id).first()
        if profile is None:
            raise HTTPException(status_code=403, detail="TPO account has no assigned college")
        if student.college_id != profile.college_id:
            raise HTTPException(status_code=404, detail="Interview not found")
        return
    profile = db.query(HRProfile).filter_by(user_id=user.id).first()
    if profile is None:
        raise HTTPException(status_code=403, detail="HR account has no assigned company")
    if job.company_id != profile.company_id:
        raise HTTPException(status_code=404, detail="Interview not found")


def _interview_details(db: Session, interview_id: int) -> InterviewDetails | None:
    return db.get(InterviewDetails, interview_id)


def _set_notes(db: Session, interview_id: int, notes: str | None) -> None:
    details = _interview_details(db, interview_id)
    if details is None:
        if notes is not None:
            db.add(InterviewDetails(interview_id=interview_id, notes=notes))
        return
    details.notes = notes


def _response(db: Session, interview: Interview) -> dict[str, object]:
    row = _application_context(db, interview.application_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Interview application not found")
    application, student, job = row
    details = _interview_details(db, interview.id)
    return {
        "id": interview.id,
        "applicationId": application.id,
        "studentId": student.id,
        "studentName": student.full_name,
        "rollNumber": student.roll_number,
        "jobTitle": job.title,
        "companyName": job.company_name or "Company",
        "roundName": interview.round_name,
        "startsAt": _response_time(interview.starts_at),
        "endsAt": _response_time(interview.ends_at),
        "mode": interview.mode,
        "meetingDetails": interview.meeting_details,
        "interviewer": interview.interviewer,
        "notes": details.notes if details else None,
        "status": interview.status,
    }


def _get_interview_context(db: Session, interview_id: int):
    interview = db.get(Interview, interview_id)
    if interview is None:
        raise HTTPException(status_code=404, detail="Interview not found")
    row = _application_context(db, interview.application_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Interview application not found")
    return interview, row


def _active_interview_exists(
    db: Session, application_id: int, excluded_id: int | None = None
) -> bool:
    query = db.query(Interview.id).filter(
        Interview.application_id == application_id,
        Interview.status.in_(("SCHEDULED", "RESCHEDULED")),
    )
    if excluded_id is not None:
        query = query.filter(Interview.id != excluded_id)
    return query.first() is not None


@router.get("")
def list_interviews(
    db: Db,
    user: InterviewViewer,
    interview_status: str | None = Query(default=None, alias="status", max_length=30),
) -> list[dict[str, object]]:
    query = (
        db.query(Interview)
        .join(Application, Interview.application_id == Application.id)
        .join(Student, Application.student_id == Student.id)
        .join(Job, Application.job_id == Job.id)
    )
    if interview_status:
        query = query.filter(Interview.status == interview_status.strip().upper())
    if user.role == Role.STUDENT.value:
        query = query.filter(func.lower(Student.email) == user.email.lower())
    elif user.role == Role.TPO.value:
        profile = db.query(TPOProfile).filter_by(user_id=user.id).first()
        if profile is None:
            raise HTTPException(status_code=403, detail="TPO account has no assigned college")
        query = query.filter(Student.college_id == profile.college_id)
    else:
        profile = db.query(HRProfile).filter_by(user_id=user.id).first()
        if profile is None:
            raise HTTPException(status_code=403, detail="HR account has no assigned company")
        query = query.filter(Job.company_id == profile.company_id)
    interviews = query.order_by(Interview.starts_at.asc(), Interview.id.asc()).all()
    return [_response(db, interview) for interview in interviews]


@router.post("", status_code=201)
def create_interview(
    payload: InterviewCreate, db: Db, user: InterviewManager
) -> dict[str, object]:
    row = _application_context(db, payload.application_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Application not found")
    application, student, job = row
    _ensure_access(db, user, application, student, job)
    normalized_status = application.status.strip().upper().replace(" ", "_")
    if normalized_status not in {"UNDER_REVIEW", "SHORTLISTED", "INTERVIEW"}:
        raise HTTPException(
            status_code=409,
            detail="The application must be under review or shortlisted before scheduling",
        )
    if _active_interview_exists(db, application.id):
        raise HTTPException(status_code=409, detail="An active interview is already scheduled")
    interview = Interview(
        application_id=application.id,
        round_name=payload.round_name.strip(),
        starts_at=_database_time(payload.starts_at),
        ends_at=_database_time(payload.ends_at) if payload.ends_at else None,
        mode=payload.mode,
        meeting_details=payload.meeting_details.strip() if payload.meeting_details else None,
        interviewer=payload.interviewer.strip() if payload.interviewer else None,
        status="SCHEDULED",
    )
    application.status = "INTERVIEW"
    db.add(interview)
    try:
        db.flush()
        _set_notes(db, interview.id, payload.notes)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Unable to schedule this interview") from None
    db.refresh(interview)
    return _response(db, interview)


@router.get("/{interview_id}")
def get_interview(
    interview_id: int, db: Db, user: InterviewViewer
) -> dict[str, object]:
    interview, row = _get_interview_context(db, interview_id)
    application, student, job = row
    _ensure_access(db, user, application, student, job)
    return _response(db, interview)


@router.patch("/{interview_id}")
def update_interview(
    interview_id: int, payload: InterviewUpdate, db: Db, user: InterviewManager
) -> dict[str, object]:
    interview, row = _get_interview_context(db, interview_id)
    application, student, job = row
    _ensure_access(db, user, application, student, job)
    if interview.status not in {"SCHEDULED", "RESCHEDULED"}:
        raise HTTPException(status_code=409, detail="Only active interviews can be rescheduled")
    changed = payload.model_dump(exclude_unset=True)
    starts_at = changed.get("starts_at", interview.starts_at)
    ends_at = changed.get("ends_at", interview.ends_at)
    starts_at = _database_time(starts_at) if starts_at else interview.starts_at
    ends_at = _database_time(ends_at) if ends_at else None
    if ends_at is not None and ends_at <= starts_at:
        raise HTTPException(status_code=422, detail="Interview end time must be after start time")
    for field in ("round_name", "mode", "meeting_details", "interviewer"):
        if field in changed:
            value = changed[field]
            setattr(interview, field, value.strip() if isinstance(value, str) else value)
    if "starts_at" in changed:
        interview.starts_at = starts_at
    if "ends_at" in changed:
        interview.ends_at = ends_at
    if "notes" in changed:
        _set_notes(db, interview.id, changed["notes"])
    interview.status = "RESCHEDULED"
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Unable to reschedule this interview") from None
    db.refresh(interview)
    return _response(db, interview)


def _update_status(
    db: Session, interview_id: int, user: User, target_status: str
) -> dict[str, object]:
    interview, row = _get_interview_context(db, interview_id)
    application, student, job = row
    _ensure_access(db, user, application, student, job)
    if interview.status not in {"SCHEDULED", "RESCHEDULED"}:
        raise HTTPException(status_code=409, detail="Only active interviews can be updated")
    interview.status = target_status
    db.commit()
    db.refresh(interview)
    return _response(db, interview)


@router.post("/{interview_id}/cancel")
def cancel_interview(
    interview_id: int, db: Db, user: InterviewManager
) -> dict[str, object]:
    return _update_status(db, interview_id, user, "CANCELLED")


@router.post("/{interview_id}/complete")
def complete_interview(
    interview_id: int, db: Db, user: InterviewManager
) -> dict[str, object]:
    return _update_status(db, interview_id, user, "COMPLETED")
