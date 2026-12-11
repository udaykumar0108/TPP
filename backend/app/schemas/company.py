
from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr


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
    company_name: str | None = None
    website: str | None = None
    industry: str | None = None
    company_size: str | None = None
    headquarters: str | None = None
    country: str | None = None
    state: str | None = None
    city: str | None = None
    location: str | None = None
    description: str | None = None

    hr_contact_name: str | None = None
    hr_designation: str | None = None
    hr_contact_email: EmailStr | None = None
    hr_contact_phone: str | None = None
    recruitment_team: str | None = None
    hiring_domains: str | None = None
    hiring_locations: str | None = None


class CompanyResponse(BaseModel):
    id: int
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

    verification_status: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
