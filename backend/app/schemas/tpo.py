from datetime import datetime

from pydantic import BaseModel


class TPOInterviewResponse(BaseModel):
    id: int
    student_name: str
    roll_number: str
    job_title: str
    company_name: str
    round_name: str
    starts_at: datetime
    ends_at: datetime | None
    mode: str
    meeting_details: str | None
    interviewer: str | None
    status: str


class TPOJobSummary(BaseModel):
    id: int
    job_title: str
    company_name: str
    location: str | None
    is_active: bool


class TPOApplicationSummary(BaseModel):
    id: int
    student_name: str
    roll_number: str
    job_title: str
    company_name: str
    status: str
    applied_at: datetime


class TPOPlacementSummary(BaseModel):
    id: int
    student_name: str
    roll_number: str
    company_name: str
    job_title: str
    placed_at: datetime


class TPODashboardResponse(BaseModel):
    college_name: str
    total_students: int
    active_jobs: int
    total_applications: int
    shortlisted_applications: int
    placements: int
    connected_companies: int
    pending_connections: int
    student_profiles: int
    recent_jobs: list[TPOJobSummary]
    recent_applications: list[TPOApplicationSummary]
    upcoming_interviews: list[TPOInterviewResponse]
    placement_activity: list[TPOPlacementSummary]
