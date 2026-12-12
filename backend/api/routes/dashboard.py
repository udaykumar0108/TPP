"""Dashboard summary counts used by the portal's overview cards."""

from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from backend.api.dependencies import get_db, require_roles
from backend.api.routes.jobs import (
    _active_job_query,
    _student_can_view_job,
    _student_for_user,
)
from backend.models import Event, Job, JobApplication, Student
from backend.models.user import User
from backend.schemas import DashboardStats

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/stats", response_model=DashboardStats)
def get_dashboard_stats(
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO", "HR", "Student")),
) -> DashboardStats:
    students = db.query(Student)
    events = db.query(Event).filter(Event.date >= date.today())
    active_jobs = _active_job_query(db, user)
    if user.role in {"TPO", "Student"}:
        students = students.filter(Student.college_id == user.college_id)
        events = events.filter(
            or_(Event.college_id.is_(None), Event.college_id == user.college_id)
        )
    if user.role == "Student":
        events = events.filter(Event.status == "Published")
        student = _student_for_user(db, user)
        eligible_jobs = [
            job
            for job in active_jobs.all()
            if _student_can_view_job(job, user, student)
        ]
        active_job_count = len(eligible_jobs)
        applications = db.query(JobApplication).filter(
            JobApplication.student_id == student.id
        )
    elif user.role == "TPO":
        active_job_count = active_jobs.count()
        applications = (
            db.query(JobApplication)
            .join(Student, JobApplication.student_id == Student.id)
            .filter(Student.college_id == user.college_id)
        )
    else:
        active_job_count = active_jobs.count()
        applications = (
            db.query(JobApplication)
            .join(Job, JobApplication.job_id == Job.id)
            .filter(Job.college_id.is_(None))
        )
    total_students = students.with_entities(func.count(Student.id)).scalar() or 0
    upcoming_events = events.with_entities(func.count(Event.id)).scalar() or 0
    total_applications = applications.with_entities(
        func.count(JobApplication.id)
    ).scalar() or 0
    shortlisted_applications = applications.filter(
        JobApplication.status.in_(("Shortlisted", "Interview", "Offered", "Accepted"))
    ).with_entities(func.count(JobApplication.id)).scalar() or 0
    recorded_placements = applications.filter(
        JobApplication.status == "Accepted"
    ).with_entities(func.count(JobApplication.id)).scalar() or 0
    # Notifications have no table/feature yet, so the existing card stays at zero.
    return DashboardStats(
        total_students=total_students,
        upcoming_events=upcoming_events,
        career_opportunities=active_job_count,
        active_jobs=active_job_count,
        total_applications=total_applications,
        shortlisted_applications=shortlisted_applications,
        recorded_placements=recorded_placements,
    )
