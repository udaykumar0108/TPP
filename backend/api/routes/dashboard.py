"""Dashboard summary counts used by the portal's overview cards."""

from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from backend.api.dependencies import get_db
from backend.models import Event, Job, Student
from backend.schemas import DashboardStats

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/stats", response_model=DashboardStats)
def get_dashboard_stats(db: Session = Depends(get_db)) -> DashboardStats:
    total_students = db.query(func.count(Student.id)).scalar() or 0
    upcoming_events = (
        db.query(func.count(Event.id))
        .filter(Event.date >= date.today())
        .scalar()
        or 0
    )
    career_opportunities = (
        db.query(func.count(Job.id))
        .filter(Job.status == "Active")
        .scalar()
        or 0
    )
    # Notifications have no table/feature yet, so the existing card stays at zero.
    return DashboardStats(
        total_students=total_students,
        upcoming_events=upcoming_events,
        career_opportunities=career_opportunities,
    )
