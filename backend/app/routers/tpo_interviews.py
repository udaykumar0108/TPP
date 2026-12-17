from datetime import date, datetime, time, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.auth import require_roles
from app.database import get_db
from app.models import (
    Application,
    Interview,
    Job,
    Role,
    Student,
    TPOProfile,
    User,
)
from app.schemas.tpo import TPOInterviewResponse

router = APIRouter(prefix="/api/tpo/interviews", tags=["TPO Interview Viewing"])


def _college_id(db: Session, user: User) -> int:
    profile = db.query(TPOProfile).filter_by(user_id=user.id).first()
    if profile is None:
        raise HTTPException(status_code=403, detail="TPO account has no assigned college")
    return profile.college_id


def _college_interviews(db: Session, college_id: int):
    return (
        db.query(Interview)
        .join(Application, Interview.application_id == Application.id)
        .join(Student, Application.student_id == Student.id)
        .filter(Student.college_id == college_id)
    )


def _to_response(interview: Interview) -> dict:
    application = interview.application
    student = application.student
    job = application.job
    return {
        "id": interview.id,
        "student_name": student.full_name,
        "roll_number": student.roll_number,
        "job_title": job.title,
        "company_name": job.company_name or "Company",
        "round_name": interview.round_name,
        "starts_at": interview.starts_at,
        "ends_at": interview.ends_at,
        "mode": interview.mode,
        "meeting_details": interview.meeting_details,
        "interviewer": interview.interviewer,
        "status": interview.status,
    }


@router.get("/", response_model=list[TPOInterviewResponse])
def list_interviews(
    q: Optional[str] = Query(default=None, max_length=150),
    status: Optional[str] = Query(default=None, max_length=30),
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    current_user: User = Depends(require_roles(Role.TPO)),
    db: Session = Depends(get_db),
):
    query = _college_interviews(db, _college_id(db, current_user))
    if q:
        search = f"%{q.strip()}%"
        query = query.join(Job, Application.job_id == Job.id).filter(
            Student.full_name.ilike(search)
            | Student.roll_number.ilike(search)
            | Job.title.ilike(search)
            | Job.company_name.ilike(search)
        )
    if status:
        query = query.filter(Interview.status == status)
    if date_from:
        query = query.filter(Interview.starts_at >= datetime.combine(date_from, time.min))
    if date_to:
        query = query.filter(Interview.starts_at < datetime.combine(date_to + timedelta(days=1), time.min))

    interviews = query.order_by(Interview.starts_at.asc(), Interview.id.asc()).all()
    return [_to_response(interview) for interview in interviews]


@router.get("/{interview_id}", response_model=TPOInterviewResponse)
def get_interview(
    interview_id: int,
    current_user: User = Depends(require_roles(Role.TPO)),
    db: Session = Depends(get_db),
):
    interview = _college_interviews(db, _college_id(db, current_user)).filter(
        Interview.id == interview_id
    ).first()
    if interview is None:
        raise HTTPException(status_code=404, detail="Interview not found")
    return _to_response(interview)
