from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.dependencies import require_roles
from app.database import get_db
from app.models.application import Application
from app.models.college import College
from app.models.interview import Interview
from app.models.job import Job
from app.models.placement import Placement
from app.models.student import Student
from app.models.user import User
from app.schemas.tpo import (
    TPOApplicationSummary,
    TPODashboardResponse,
    TPOInterviewResponse,
    TPOJobSummary,
    TPOPlacementSummary,
)

router = APIRouter(prefix="/api/tpo/dashboard", tags=["TPO Dashboard"])


def _college_id(user: User) -> int:
    if user.college_id is None:
        raise HTTPException(status_code=404, detail="No college is linked to this TPO account")
    return user.college_id


def _college_application_query(db: Session, college_id: int):
    return db.query(Application).join(Student).filter(Student.college_id == college_id)


def _interview_summary(interview: Interview) -> dict:
    application = interview.application
    student = application.student
    job = application.job
    return {
        "id": interview.id,
        "student_name": student.full_name,
        "roll_number": student.roll_number,
        "job_title": job.job_title,
        "company_name": job.company.company_name,
        "round_name": interview.round_name,
        "starts_at": interview.starts_at,
        "ends_at": interview.ends_at,
        "mode": interview.mode,
        "meeting_details": interview.meeting_details,
        "interviewer": interview.interviewer,
        "status": interview.status,
    }


@router.get("/", response_model=TPODashboardResponse)
def get_tpo_dashboard(
    current_user: User = Depends(require_roles("TPO")),
    db: Session = Depends(get_db),
):
    college_id = _college_id(current_user)
    college = db.query(College).filter(College.id == college_id).first()
    if college is None:
        raise HTTPException(status_code=404, detail="College not found")

    applications = _college_application_query(db, college_id)
    job_ids = (
        select(Application.job_id)
        .join(Student, Application.student_id == Student.id)
        .where(Student.college_id == college_id)
        .distinct()
    )
    total_students = db.query(Student).filter(Student.college_id == college_id).count()
    active_jobs = db.query(Job).filter(Job.id.in_(job_ids), Job.is_active.is_(True)).count()
    total_applications = applications.count()
    shortlisted_applications = applications.filter(Application.status == "SHORTLISTED").count()
    placements = (
        db.query(Placement)
        .join(Application, Placement.application_id == Application.id)
        .join(Student, Application.student_id == Student.id)
        .filter(Student.college_id == college_id)
    )

    recent_jobs = (
        db.query(Job)
        .filter(Job.id.in_(job_ids))
        .order_by(Job.created_at.desc(), Job.id.desc())
        .limit(5)
        .all()
    )
    recent_applications = (
        applications.join(Job, Application.job_id == Job.id)
        .order_by(Application.applied_at.desc(), Application.id.desc())
        .limit(5)
        .all()
    )
    upcoming_interviews = (
        db.query(Interview)
        .join(Application, Interview.application_id == Application.id)
        .join(Student, Application.student_id == Student.id)
        .filter(
            Student.college_id == college_id,
            Interview.starts_at >= datetime.utcnow(),
            Interview.status.in_(("SCHEDULED", "RESCHEDULED")),
        )
        .order_by(Interview.starts_at.asc(), Interview.id.asc())
        .limit(5)
        .all()
    )
    placement_activity = (
        placements.join(Job, Application.job_id == Job.id)
        .order_by(Placement.placed_at.desc(), Placement.id.desc())
        .limit(5)
        .all()
    )

    return {
        "college_name": college.name,
        "total_students": total_students,
        "active_jobs": active_jobs,
        "total_applications": total_applications,
        "shortlisted_applications": shortlisted_applications,
        "placements": placements.count(),
        "connected_companies": None,
        "recent_jobs": [
            {
                "id": job.id,
                "job_title": job.job_title,
                "company_name": job.company.company_name,
                "location": job.location,
                "is_active": job.is_active,
            }
            for job in recent_jobs
        ],
        "recent_applications": [
            {
                "id": application.id,
                "student_name": application.student.full_name,
                "roll_number": application.student.roll_number,
                "job_title": application.job.job_title,
                "company_name": application.job.company.company_name,
                "status": application.status,
                "applied_at": application.applied_at,
            }
            for application in recent_applications
        ],
        "upcoming_interviews": [_interview_summary(interview) for interview in upcoming_interviews],
        "placement_activity": [
            {
                "id": placement.id,
                "student_name": placement.application.student.full_name,
                "roll_number": placement.application.student.roll_number,
                "company_name": placement.application.job.company.company_name,
                "job_title": placement.application.job.job_title,
                "placed_at": placement.placed_at,
            }
            for placement in placement_activity
        ],
    }
