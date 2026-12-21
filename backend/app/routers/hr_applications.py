from datetime import date, datetime, time, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import String, and_, cast, func, or_
from sqlalchemy.orm import Session

from app.auth import require_roles
from app.database import get_db
from app.models import (
    Application,
    College,
    HRProfile,
    Interview,
    InterviewDetails,
    Job,
    Role,
    Student,
    StudentProfile,
    User,
)
from app.schemas.applications import (
    ApplicationStatus,
    ApplicationStatusUpdate,
    HRApplicationResponse,
)

router = APIRouter(prefix="/api/hr/applications", tags=["HR Job Applications"])


def _company_application_query(db: Session, company_id: int):
    return (
        db.query(Application)
        .join(Job, Application.job_id == Job.id)
        .join(Student, Application.student_id == Student.id)
        .filter(Job.company_id == company_id)
    )


def _to_response(application: Application, db: Session) -> dict:
    student = application.student
    job = application.job
    interview = (
        db.query(Interview)
        .filter(Interview.application_id == application.id)
        .order_by(Interview.starts_at.desc(), Interview.id.desc())
        .first()
    )
    interview_details = (
        db.get(InterviewDetails, interview.id) if interview is not None else None
    )
    college = db.get(College, student.college_id) if student.college_id else None

    profile = None
    if not student.branch or not student.graduation_year:
        profile = db.query(StudentProfile).join(User, User.id == StudentProfile.user_id).filter(
            StudentProfile.college_id == student.college_id,
            func.lower(User.email) == student.email.lower(),
        ).first()

    return {
        "id": application.id,
        "name": student.full_name,
        "email": student.email,
        "phone": student.phone,
        "branch": student.branch or (profile.branch if profile else None),
        "graduation_year": student.graduation_year or (str(profile.graduation_year) if profile else None),
        "college": college.college_name if college else "College not listed",
        "skills": student.skills or [],
        "job_title": job.job_title,
        "company": job.company.company_name,
        "location": job.location,
        "applied_date": application.applied_at,
        "status": application.status,
        "interview": {
            "id": interview.id,
            "round_name": interview.round_name,
            "starts_at": interview.starts_at,
            "ends_at": interview.ends_at,
            "mode": interview.mode,
            "meeting_details": interview.meeting_details,
            "interviewer": interview.interviewer,
            "notes": interview_details.notes if interview_details else None,
            "status": interview.status,
        } if interview is not None else None,
        "resume_name": None,
        "resume_available": False,
    }


def _get_company_application(db: Session, company_id: int, application_id: int) -> Application:
    application = _company_application_query(db, company_id).filter(
        Application.id == application_id
    ).first()
    if application is None:
        raise HTTPException(status_code=404, detail="Application not found")
    return application


def _company_id(user: User) -> int:
    if user.company_id is None:
        raise HTTPException(status_code=404, detail="No company is linked to this HR account")
    return user.company_id


@router.get("/", response_model=list[HRApplicationResponse])
def list_applications(
    q: Optional[str] = Query(default=None, max_length=150),
    status: Optional[ApplicationStatus] = None,
    job_id: Optional[int] = Query(default=None, gt=0),
    branch: Optional[str] = Query(default=None, max_length=150),
    graduation_year: Optional[str] = Query(default=None, max_length=4),
    applied_from: Optional[date] = None,
    applied_to: Optional[date] = None,
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(require_roles(Role.HR)),
    db: Session = Depends(get_db),
):
    query = _company_application_query(db, _company_id(current_user))

    if q:
        search = f"%{q.strip()}%"
        query = query.filter(or_(
            Student.full_name.ilike(search),
            Student.email.ilike(search),
            Student.phone.ilike(search),
            Job.job_title.ilike(search),
        ))
    if status:
        query = query.filter(Application.status == status)
    if job_id:
        query = query.filter(Application.job_id == job_id)
    if branch or graduation_year:
        query = query.outerjoin(User, func.lower(User.email) == func.lower(Student.email)).outerjoin(
            StudentProfile, and_(StudentProfile.user_id == User.id, StudentProfile.college_id == Student.college_id)
        )
    if branch:
        query = query.filter(func.coalesce(Student.branch, StudentProfile.branch) == branch)
    if graduation_year:
        query = query.filter(func.coalesce(Student.graduation_year, cast(StudentProfile.graduation_year, String)) == graduation_year)
    if applied_from:
        query = query.filter(Application.applied_at >= datetime.combine(applied_from, time.min))
    if applied_to:
        query = query.filter(Application.applied_at < datetime.combine(applied_to + timedelta(days=1), time.min))

    applications = query.order_by(
        Application.applied_at.desc(), Application.id.desc()
    ).offset(offset).limit(limit).all()
    return [_to_response(application, db) for application in applications]


@router.get("/{application_id}", response_model=HRApplicationResponse)
def get_application(
    application_id: int,
    current_user: User = Depends(require_roles(Role.HR)),
    db: Session = Depends(get_db),
):
    application = _get_company_application(db, _company_id(current_user), application_id)
    return _to_response(application, db)


@router.patch("/{application_id}/status", response_model=HRApplicationResponse)
def update_application_status(
    application_id: int,
    status_data: ApplicationStatusUpdate,
    current_user: User = Depends(require_roles(Role.HR)),
    db: Session = Depends(get_db),
):
    application = _get_company_application(db, _company_id(current_user), application_id)
    application.status = status_data.status
    db.commit()
    db.refresh(application)
    return _to_response(application, db)
