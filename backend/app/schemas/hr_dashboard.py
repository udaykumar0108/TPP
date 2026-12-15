from datetime import datetime

from pydantic import BaseModel, ConfigDict


class HRDashboardRecruiter(BaseModel):
    id: int
    full_name: str
    designation: str
    is_active: bool
    created_at: datetime | None

    model_config = ConfigDict(from_attributes=True)


class HRDashboardApplication(BaseModel):
    id: int
    student_name: str
    job_title: str
    status: str
    applied_at: datetime


class HRDashboardResponse(BaseModel):
    company_name: str
    verification_status: str
    total_recruiters: int
    active_recruiters: int
    inactive_recruiters: int
    recent_recruiters: list[HRDashboardRecruiter]
    total_jobs: int
    active_jobs: int
    total_applications: int
    shortlisted_applications: int
    upcoming_interviews: int
    recent_applications: list[HRDashboardApplication]
