from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict


ApplicationStatus = Literal[
    "APPLIED",
    "UNDER_REVIEW",
    "SHORTLISTED",
    "INTERVIEW",
    "OFFERED",
    "ACCEPTED",
    "REJECTED",
    "WITHDRAWN",
    "DECLINED",
]


class ApplicationStatusUpdate(BaseModel):
    status: ApplicationStatus


class HRApplicationResponse(BaseModel):
    id: int
    name: str
    email: str
    phone: str | None
    branch: str | None
    graduation_year: str | None
    college: str
    skills: list[str]
    job_title: str
    company: str
    location: str | None
    applied_date: datetime
    status: str
    interview: str | None
    resume_name: str | None = None
    resume_available: bool = False

    model_config = ConfigDict(from_attributes=True)
