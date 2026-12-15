from datetime import date, datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


ApplicationMethod = Literal["INTERNAL", "EXTERNAL"]
InternshipStatus = Literal["DRAFT", "OPEN", "CLOSED"]
InternshipApplicationStatus = Literal[
    "APPLIED", "UNDER_REVIEW", "SHORTLISTED", "SELECTED", "REJECTED"
]


class InternshipBase(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    organization: str = Field(min_length=2, max_length=200)
    description: str = Field(min_length=10)
    domain: str = Field(min_length=2, max_length=150)
    required_skills: list[str] = Field(default_factory=list)

    duration: str = Field(min_length=1, max_length=100)
    start_date: date | None = None
    end_date: date | None = None

    work_mode: str = Field(min_length=2, max_length=50)
    location: str = Field(min_length=2, max_length=200)
    stipend: Decimal | None = Field(default=None, ge=0)
    eligibility: str = Field(min_length=2)

    application_deadline: date
    application_method: ApplicationMethod = "INTERNAL"
    external_application_url: str | None = Field(default=None, max_length=1000)

    @model_validator(mode="after")
    def validate_dates_and_method(self):
        if self.start_date and self.end_date and self.end_date < self.start_date:
            raise ValueError("End date cannot be before start date")

        if self.application_method == "EXTERNAL" and not self.external_application_url:
            raise ValueError("External application URL is required")

        if self.application_method == "INTERNAL" and self.external_application_url:
            raise ValueError("External URL must be empty for internal applications")

        return self


class InternshipCreate(InternshipBase):
    pass


class InternshipUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=200)
    organization: str | None = Field(default=None, min_length=2, max_length=200)
    description: str | None = Field(default=None, min_length=10)
    domain: str | None = Field(default=None, min_length=2, max_length=150)
    required_skills: list[str] | None = None
    duration: str | None = None
    start_date: date | None = None
    end_date: date | None = None
    work_mode: str | None = None
    location: str | None = None
    stipend: Decimal | None = Field(default=None, ge=0)
    eligibility: str | None = None
    application_deadline: date | None = None
    application_method: ApplicationMethod | None = None
    external_application_url: str | None = None


class InternshipResponse(InternshipBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    company_id: int
    status: InternshipStatus
    created_at: datetime
    updated_at: datetime


class InternshipApplicationStatusUpdate(BaseModel):
    status: InternshipApplicationStatus


class InternshipApplicationResponse(BaseModel):
    id: int
    internship_id: int
    student_id: int
    student_name: str
    student_email: str
    branch: str | None = None
    status: InternshipApplicationStatus
    applied_at: datetime
