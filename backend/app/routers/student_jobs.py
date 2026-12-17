from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth import require_roles
from app.database import get_db
from app.models import (
    Application,
    College,
    HRProfile,
    Job,
    JobStatus,
    Placement,
    Role,
    SavedOpportunity,
    Student,
    StudentProfile,
    TPOProfile,
    User,
)
from app.schemas.applications import ApplicationStatusUpdate
from app.schemas.job_compat import JobOpportunityRead
from app.routers.jobs import _job_opportunity_read


router = APIRouter(tags=["Student job opportunities"])
Db = Annotated[Session, Depends(get_db)]
StudentUser = Annotated[User, Depends(require_roles(Role.STUDENT))]
ReviewerUser = Annotated[User, Depends(require_roles(Role.HR, Role.TPO, Role.ADMIN))]


class JobApplicationCreate(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    job_id: int


class StudentApplicationRead(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    id: int
    job_id: int
    student_id: int
    status: str
    applied_at: datetime
    updated_at: datetime
    job_title: str | None
    company: str | None


class SavedOpportunityRead(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    id: int
    job_id: int
    created_at: datetime
    job: JobOpportunityRead


class ApplicationApplicantRead(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    id: int
    job_id: int
    student_id: int
    student_name: str
    student_email: str
    department: str
    graduation_year: str
    status: str
    cover_letter: str | None
    applied_at: datetime
    updated_at: datetime
    job_title: str | None
    company: str | None


def _student_for_user(db: Session, user: User) -> Student:
    student = db.query(Student).filter(Student.email.ilike(user.email)).first()
    if student is None:
        raise HTTPException(
            status_code=409,
            detail="Complete your student profile before using job opportunities",
        )
    return student


def _active_job(db: Session, job_id: int) -> Job:
    job = db.get(Job, job_id)
    if job is None or job.status != JobStatus.OPEN:
        raise HTTPException(status_code=404, detail="Active job not found")
    deadline = job.application_deadline
    if deadline.tzinfo is None:
        deadline = deadline.replace(tzinfo=timezone.utc)
    if deadline <= datetime.now(timezone.utc):
        raise HTTPException(status_code=409, detail="The application deadline has passed")
    return job


def _student_application_read(application: Application) -> StudentApplicationRead:
    return StudentApplicationRead(
        id=application.id,
        job_id=application.job_id,
        student_id=application.student_id,
        status=_status_label(application.status),
        applied_at=application.applied_at,
        updated_at=application.updated_at,
        job_title=application.job.title,
        company=application.job.company_name,
    )


def _applicant_read(application: Application) -> ApplicationApplicantRead:
    student = application.student
    return ApplicationApplicantRead(
        id=application.id,
        job_id=application.job_id,
        student_id=application.student_id,
        student_name=student.full_name,
        student_email=student.email,
        department=student.branch or "",
        graduation_year=student.graduation_year or "",
        status=_status_label(application.status),
        cover_letter=None,
        applied_at=application.applied_at,
        updated_at=application.updated_at,
        job_title=application.job.title,
        company=application.job.company_name,
    )


def _status_label(value: str) -> str:
    labels = {
        "APPLIED": "Applied",
        "UNDER_REVIEW": "Under Review",
        "SHORTLISTED": "Shortlisted",
        "INTERVIEW": "Interview",
        "OFFERED": "Offered",
        "ACCEPTED": "Accepted",
        "REJECTED": "Rejected",
        "WITHDRAWN": "Withdrawn",
        "DECLINED": "Declined",
    }
    return labels.get(value.upper(), value)


def _require_job_reviewer(db: Session, job: Job, user: User) -> None:
    role = getattr(user.role, "value", user.role)
    if role == Role.ADMIN.value:
        return
    if role == Role.HR.value:
        profile = db.query(HRProfile).filter_by(user_id=user.id).first()
        if profile is not None and profile.company_id == job.company_id:
            return
    if role == Role.TPO.value:
        profile = db.query(TPOProfile).filter_by(user_id=user.id).first()
        college = db.get(College, profile.college_id) if profile is not None else None
        if profile is not None and (
            job.recruiter_id == user.id
            or (college is not None and college.college_name in (job.target_colleges or []))
        ):
            return
    raise HTTPException(status_code=404, detail="Job not found")


@router.get(
    "/api/jobs/{job_id}/applications",
    response_model=list[ApplicationApplicantRead],
)
@router.get(
    "/api/jobs/{job_id}/applicants",
    response_model=list[ApplicationApplicantRead],
)
def list_job_applicants(
    job_id: int,
    db: Db,
    user: ReviewerUser,
    page_size: int = Query(default=100, alias="pageSize", ge=1, le=100),
) -> list[ApplicationApplicantRead]:
    job = db.get(Job, job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    _require_job_reviewer(db, job, user)
    applications = (
        db.query(Application)
        .filter(Application.job_id == job.id)
        .order_by(Application.applied_at.desc(), Application.id.desc())
        .limit(page_size)
        .all()
    )
    return [_applicant_read(application) for application in applications]


@router.get("/api/applications/me", response_model=list[StudentApplicationRead])
def list_my_applications(db: Db, user: StudentUser) -> list[StudentApplicationRead]:
    student = _student_for_user(db, user)
    applications = (
        db.query(Application)
        .filter(Application.student_id == student.id)
        .order_by(Application.applied_at.desc(), Application.id.desc())
        .all()
    )
    return [_student_application_read(item) for item in applications]


@router.post(
    "/api/applications",
    response_model=StudentApplicationRead,
    status_code=status.HTTP_201_CREATED,
)
def create_application(
    payload: JobApplicationCreate, db: Db, user: StudentUser
) -> StudentApplicationRead:
    student = _student_for_user(db, user)
    job = _active_job(db, payload.job_id)
    application = Application(job_id=job.id, student_id=student.id, status="APPLIED")
    db.add(application)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="You have already applied to this job") from None
    db.refresh(application)
    return _student_application_read(application)


@router.get(
    "/api/opportunities/saved",
    response_model=list[SavedOpportunityRead],
)
def list_saved_opportunities(db: Db, user: StudentUser) -> list[SavedOpportunityRead]:
    student = _student_for_user(db, user)
    rows = (
        db.query(SavedOpportunity)
        .filter(SavedOpportunity.student_id == student.id)
        .order_by(SavedOpportunity.created_at.desc(), SavedOpportunity.id.desc())
        .all()
    )
    results = []
    for row in rows:
        job = db.get(Job, row.job_id)
        if job is not None:
            results.append(SavedOpportunityRead(
                id=row.id,
                job_id=row.job_id,
                created_at=row.created_at,
                job=_job_opportunity_read(job),
            ))
    return results


@router.post(
    "/api/opportunities/saved",
    response_model=SavedOpportunityRead,
    status_code=status.HTTP_201_CREATED,
)
def save_opportunity(
    payload: JobApplicationCreate, db: Db, user: StudentUser
) -> SavedOpportunityRead:
    student = _student_for_user(db, user)
    job = _active_job(db, payload.job_id)
    row = SavedOpportunity(student_id=student.id, job_id=job.id)
    db.add(row)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="This opportunity is already saved") from None
    db.refresh(row)
    return SavedOpportunityRead(
        id=row.id,
        job_id=row.job_id,
        created_at=row.created_at,
        job=_job_opportunity_read(job),
    )


@router.delete("/api/opportunities/saved/{saved_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_saved_opportunity(saved_id: int, db: Db, user: StudentUser) -> Response:
    student = _student_for_user(db, user)
    row = (
        db.query(SavedOpportunity)
        .filter_by(id=saved_id, student_id=student.id)
        .first()
    )
    if row is None:
        raise HTTPException(status_code=404, detail="Saved opportunity not found")
    db.delete(row)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.patch(
    "/api/applications/{application_id}/status",
    response_model=ApplicationApplicantRead,
)
def update_application_status(
    application_id: int,
    payload: ApplicationStatusUpdate,
    db: Db,
    user: ReviewerUser,
) -> ApplicationApplicantRead:
    application = db.get(Application, application_id)
    if application is None:
        raise HTTPException(status_code=404, detail="Application not found")

    role = getattr(user.role, "value", user.role)
    if role == Role.HR.value:
        profile = db.query(HRProfile).filter_by(user_id=user.id).first()
        if profile is None or profile.company_id != application.job.company_id:
            raise HTTPException(status_code=404, detail="Application not found")
    elif role == Role.TPO.value:
        profile = db.query(TPOProfile).filter_by(user_id=user.id).first()
        if profile is None or application.student.college_id != profile.college_id:
            raise HTTPException(status_code=404, detail="Application not found")

    application.status = payload.status
    placement = (
        db.query(Placement)
        .filter_by(application_id=application.id)
        .first()
    )
    if payload.status == "ACCEPTED" and placement is None:
        db.add(Placement(application_id=application.id))
    elif payload.status != "ACCEPTED" and placement is not None:
        db.delete(placement)
    db.commit()
    db.refresh(application)
    return _applicant_read(application)
