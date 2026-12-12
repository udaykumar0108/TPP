from fastapi import APIRouter, Depends

from backend.api.dependencies import get_current_user
from backend.models import User


router = APIRouter(prefix="/api/navigation", tags=["navigation"])


@router.get("/me")
def my_navigation(user: User = Depends(get_current_user)) -> dict[str, list[dict[str, str]]]:
    common = [
        {"module": "notifications", "label": "Notifications", "path": "/notifications"},
    ]
    if user.role == "TPO":
        modules = [
            {"module": "dashboard", "label": "Dashboard", "path": "/dashboard"},
            {"module": "students", "label": "Student Management", "path": "/tpo/students"},
            {"module": "events", "label": "Events & Workshops", "path": "/events"},
            {"module": "jobs", "label": "Career Opportunities", "path": "/careers"},
            {"module": "interviews", "label": "Interview Management", "path": "/tpo-interview-list.html"},
        ]
    elif user.role == "Student":
        modules = [
            {"module": "dashboard", "label": "Dashboard", "path": "/dashboard"},
            {"module": "jobs", "label": "Job Opportunities", "path": "/student/jobs"},
            {"module": "events", "label": "College Events", "path": "/student/events"},
            {"module": "profile", "label": "Student Profile", "path": "/student/profile"},
            {"module": "participations", "label": "My Participations", "path": "/student/participations"},
            {"module": "interviews", "label": "My Interviews", "path": "/student/interviews"},
        ]
    elif user.role == "PlatformAdmin":
        modules = [
            {"module": "dashboard", "label": "Platform Admin", "path": "/admin"},
            {"module": "colleges", "label": "Review Colleges", "path": "/admin/colleges"},
            {"module": "companies", "label": "Review Companies", "path": "/admin/companies"},
            {"module": "settings", "label": "Platform Settings", "path": "/admin/settings"},
        ]
    else:
        modules = [
            {"module": "dashboard", "label": "HR Dashboard", "path": "/hr-dashboard.html"},
            {"module": "company", "label": "Company Profile", "path": "/company-profile.html"},
            {"module": "jobs", "label": "Job Management", "path": "/careers"},
        ]
    return {"items": modules + common}
