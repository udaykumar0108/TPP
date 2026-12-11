
from datetime import datetime, timezone
from decimal import Decimal
from typing import Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
    model_validator,
)


class JobBase(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    description: str = Field(min_length=10)
    category: str | None = Field(default=None, max_length=100)

    employment_type: str = Field(min_length=2, max_length=50)
    work_mode: str = Field(min_length=2, max_length=50)
    location: str = Field(min_length=2, max_length=200)

    required_skills: list[str] = Field(default_factory=list)

    # Company details
    company_name: str | None = Field(default=None, max_length=200)

    # Eligibility criteria
    degree: str | None = Field(default=None, max_length=100)
    branches: list[str] | None = None
    graduation_years: list[str] | None = None
    cgpa: Decimal | None = Field(default=None, ge=0, le=10)
    backlogs: str | None = Field(default=None, max_length=100)
    experience: str | None = Field(default=None, max_length=100)
    target_colleges: list[str] | None = None
    visibility: Literal["Public", "Restricted"] = "Public"

    # Salary details
    salary_min: Decimal | None = Field(default=None, ge=0)
    salary_max: Decimal | None = Field(default=None, ge=0)
    currency: str | None = Field(default=None, max_length=10)

    application_deadline: datetime

    @field_validator("application_deadline")
    @classmethod
    def validate_deadline(cls, value: datetime):
        if value.tzinfo is None or value.utcoffset() is None:
            raise ValueError(
                "Application deadline must include timezone information"
            )

        if value <= datetime.now(timezone.utc):
            raise ValueError("Application deadline must be in the future")

        return value

    @model_validator(mode="after")
    def validate_salary_range(self):
        if (
            self.salary_min is not None
            and self.salary_max is not None
            and self.salary_max < self.salary_min
        ):
            raise ValueError("Maximum salary cannot be less than minimum salary")

        return self




class JobCreate(JobBase):
    # Company and recruiter identifiers
    company_id: int = Field(gt=0)
    recruiter_id: int = Field(gt=0)

    # Company name is required when creating a job
    company_name: str = Field(min_length=2, max_length=200)




class JobUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=200)
    description: str | None = Field(default=None, min_length=10)
    category: str | None = Field(default=None, max_length=100)

    employment_type: str | None = Field(default=None, min_length=2, max_length=50)
    work_mode: str | None = Field(default=None, min_length=2, max_length=50)
    location: str | None = Field(default=None, min_length=2, max_length=200)

    required_skills: list[str] | None = None

    # Company details
    company_name: str | None = Field(default=None, max_length=200)

    # Eligibility criteria
    degree: str | None = Field(default=None, max_length=100)
    branches: list[str] | None = None
    graduation_years: list[str] | None = None
    cgpa: Decimal | None = Field(default=None, ge=0, le=10)
    backlogs: str | None = Field(default=None, max_length=100)
    experience: str | None = Field(default=None, max_length=100)
    target_colleges: list[str] | None = None
    visibility: Literal["Public", "Restricted"] | None = None

    # Salary details
    salary_min: Decimal | None = Field(default=None, ge=0)
    salary_max: Decimal | None = Field(default=None, ge=0)
    currency: str | None = Field(default=None, max_length=10)

    application_deadline: datetime | None = None

    @field_validator("application_deadline")
    @classmethod
    def validate_deadline(cls, value):
        if value is not None:
            if value.tzinfo is None or value.utcoffset() is None:
                raise ValueError(
                    "Application deadline must include timezone information"
                )

            if value <= datetime.now(timezone.utc):
                raise ValueError("Application deadline must be in the future")

        return value

    @model_validator(mode="after")
    def validate_salary_range(self):
        if (
            self.salary_min is not None
            and self.salary_max is not None
            and self.salary_max < self.salary_min
        ):
            raise ValueError("Maximum salary cannot be less than minimum salary")

        return self




class JobResponse(JobBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    company_id: int
    recruiter_id: int
    status: str
    created_at: datetime
    updated_at: datetime

