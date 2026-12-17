
from datetime import datetime
import re

from pydantic import BaseModel, ConfigDict, EmailStr, field_validator


class CompanyCreate(BaseModel):
    company_name: str
    website: str | None = None
    industry: str
    company_size: str | None = None
    headquarters: str | None = None
    country: str
    state: str | None = None
    city: str | None = None
    location: str | None = None
    description: str | None = None

    hr_contact_name: str
    hr_designation: str
    hr_contact_email: EmailStr
    hr_contact_phone: str | None = None
    recruitment_team: str | None = None
    hiring_domains: str | None = None
    hiring_locations: str | None = None


class CompanyUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    company_name: str | None = None
    website: str | None = None
    industry: str | None = None
    company_size: str | None = None
    headquarters: str | None = None
    country: str | None = None

    hr_contact_name: str | None = None
    hr_designation: str | None = None
    hr_contact_email: str | None = None
    hr_contact_phone: str | None = None

    @field_validator("hr_contact_email")
    @classmethod
    def validate_hr_contact_email(cls, value):
        if value is not None and not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", value.strip()):
            raise ValueError("Enter a valid recruitment email address")
        return value.strip() if value is not None else None


class CompanyResponse(BaseModel):
    id: int
    company_name: str
    website: str | None = None
    industry: str
    company_size: str | None = None
    headquarters: str | None = None
    country: str

    hr_contact_name: str
    hr_designation: str | None = None
    hr_contact_email: str | None = None
    hr_contact_phone: str | None = None

    verification_status: str
    has_verification_document: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
