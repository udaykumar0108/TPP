from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, field_validator
from pydantic.alias_generators import to_camel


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

    @field_validator("status", mode="before")
    @classmethod
    def normalize_status(cls, value: object) -> object:
        if not isinstance(value, str):
            return value
        normalized = value.strip().upper().replace("-", "_").replace(" ", "_")
        aliases = {
            "APPLIED": "APPLIED",
            "UNDER_REVIEW": "UNDER_REVIEW",
            "SHORTLISTED": "SHORTLISTED",
            "INTERVIEW": "INTERVIEW",
            "OFFERED": "OFFERED",
            "ACCEPTED": "ACCEPTED",
            "REJECTED": "REJECTED",
            "WITHDRAWN": "WITHDRAWN",
            "DECLINED": "DECLINED",
        }
        return aliases.get(normalized, value)


class HRInterviewSummary(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    id: int
    round_name: str
    starts_at: datetime
    ends_at: datetime | None
    mode: str
    meeting_details: str | None
    interviewer: str | None
    notes: str | None
    status: str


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
    interview: HRInterviewSummary | None
    resume_name: str | None = None
    resume_available: bool = False

    model_config = ConfigDict(from_attributes=True)
