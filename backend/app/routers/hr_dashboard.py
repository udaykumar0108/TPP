from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.dependencies import require_roles
from app.database import get_db
from app.models.application import Application
from app.models.company import Company
from app.models.interview import Interview
from app.models.job import Job
from app.models.recruiter import Recruiter
from app.models.student import Student
from app.models.user import User
from app.schemas.hr_dashboard import HRDashboardResponse

router = APIRouter(
    prefix="/api/hr/dashboard",
    tags=["HR Dashboard"],
)


@router.get("/", response_model=HRDashboardResponse)
def get_hr_dashboard(
    current_user: User = Depends(require_roles("HR")),
    db: Session = Depends(get_db),
):
    if current_user.company_id is None:
        raise HTTPException(
            status_code=404,
            detail="No company is linked to this HR account",
        )

    company = db.query(Company).filter(
        Company.id == current_user.company_id
    ).first()

    if company is None:
        raise HTTPException(
            status_code=404,
            detail="Company profile not found",
        )

    recruiters = db.query(Recruiter).filter(
        Recruiter.company_id == current_user.company_id
    )
    total_recruiters = recruiters.count()
    active_recruiters = recruiters.filter(
        Recruiter.is_active.is_(True)
    ).count()
    recent_recruiters = recruiters.order_by(
        Recruiter.created_at.desc(),
        Recruiter.id.desc(),
    ).limit(5).all()
    jobs = db.query(Job).filter(Job.company_id == current_user.company_id)
    applications = (
        db.query(Application)
        .join(Job, Application.job_id == Job.id)
        .filter(Job.company_id == current_user.company_id)
    )
    recent_applications = (
        applications.join(Student, Application.student_id == Student.id)
        .order_by(Application.applied_at.desc(), Application.id.desc())
        .limit(5)
        .all()
    )
    upcoming_interviews = (
        db.query(Interview)
        .join(Application, Interview.application_id == Application.id)
        .join(Job, Application.job_id == Job.id)
        .filter(
            Job.company_id == current_user.company_id,
            Interview.starts_at >= datetime.utcnow(),
            Interview.status.in_(("SCHEDULED", "RESCHEDULED")),
        )
        .count()
    )

    return {
        "company_name": company.company_name,
        "verification_status": company.verification_status,
        "total_recruiters": total_recruiters,
        "active_recruiters": active_recruiters,
        "inactive_recruiters": total_recruiters - active_recruiters,
        "recent_recruiters": recent_recruiters,
        "total_jobs": jobs.count(),
        "active_jobs": jobs.filter(Job.is_active.is_(True)).count(),
        "total_applications": applications.count(),
        "shortlisted_applications": applications.filter(
            Application.status == "SHORTLISTED"
        ).count(),
        "upcoming_interviews": upcoming_interviews,
        "recent_applications": [
            {
                "id": application.id,
                "student_name": application.student.full_name,
                "job_title": application.job.job_title,
                "status": application.status,
                "applied_at": application.applied_at,
            }
            for application in recent_applications
        ],
    }
