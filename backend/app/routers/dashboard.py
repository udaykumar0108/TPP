from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.permissions import allow_roles
from app.database import get_db
from app.models.application import Application
from app.models.jobs import Job, JobStatus
from app.models.opportunity import Opportunity, OpportunityType
from app.models.placement import Placement
from app.models.student import Student
from app.models.student_profile import StudentProfile
from app.models.tpo_profile import TPOProfile
from app.models.user import User, UserRole


router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("/stats")
def get_dashboard_stats(
    current_user: User = Depends(
        allow_roles(UserRole.STUDENT, UserRole.TPO)
    ),
    db: Session = Depends(get_db),
) -> dict[str, int]:
    now = datetime.now(timezone.utc)
    active_jobs = db.query(Job).filter(
        Job.status == JobStatus.OPEN,
        Job.application_deadline > now,
    )
    upcoming_events = (
        db.query(Opportunity)
        .filter(
            Opportunity.opportunity_type == OpportunityType.EVENT.value,
            Opportunity.is_published.is_(True),
            Opportunity.starts_at >= now,
        )
        .count()
    )

    if current_user.role == UserRole.TPO:
        profile = (
            db.query(TPOProfile)
            .filter(TPOProfile.user_id == current_user.id)
            .first()
        )
        if profile is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No college is linked to this TPO account",
            )

        legacy_student_emails = db.query(Student.email).filter(
            Student.college_id == profile.college_id
        ).all()
        profile_student_emails = (
            db.query(User.email)
            .join(StudentProfile, StudentProfile.user_id == User.id)
            .filter(
                StudentProfile.college_id == profile.college_id,
                User.role == UserRole.STUDENT,
            )
            .all()
        )
        student_emails = {
            email.casefold()
            for (email,) in legacy_student_emails + profile_student_emails
            if email
        }
        applications = (
            db.query(Application)
            .join(Student, Application.student_id == Student.id)
            .filter(Student.college_id == profile.college_id)
        )
        placements = (
            db.query(Placement)
            .join(Application, Placement.application_id == Application.id)
            .join(Student, Application.student_id == Student.id)
            .filter(Student.college_id == profile.college_id)
        )
        total_students = len(student_emails)
    else:
        student = (
            db.query(Student)
            .filter(func.lower(Student.email) == current_user.email.lower())
            .first()
        )
        applications = (
            db.query(Application).filter(Application.student_id == student.id)
            if student
            else None
        )
        placements = (
            db.query(Placement)
            .join(Application, Placement.application_id == Application.id)
            .filter(Application.student_id == student.id)
            if student
            else None
        )
        total_students = 0

    return {
        "totalStudents": total_students,
        "upcomingEvents": upcoming_events,
        "careerOpportunities": active_jobs.count(),
        "totalApplications": applications.count() if applications is not None else 0,
        "shortlistedApplications": (
            applications.filter(
                Application.status.in_(
                    ("SHORTLISTED", "INTERVIEW", "OFFERED", "ACCEPTED")
                )
            ).count()
            if applications is not None
            else 0
        ),
        "recordedPlacements": placements.count() if placements is not None else 0,
    }
