from datetime import date, datetime
from typing import Literal
from urllib.parse import urlsplit

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator
from pydantic.alias_generators import to_camel


class APIModel(BaseModel):
    """Shared validation/serialization settings for all request and response DTOs."""

    model_config = ConfigDict(
        alias_generator=to_camel,
        from_attributes=True,
        populate_by_name=True,
        str_strip_whitespace=True,
    )


ProviderStatus = Literal[
    "PENDING",
    "APPROVED",
    "REJECTED",
    "NEEDS_CORRECTION",
    "SUSPENDED",
    "DISABLED",
]
ProviderOpportunityStatus = Literal["Draft", "Published", "Closed"]
ProviderOpportunityMode = Literal["Online", "Offline", "Hybrid"]


def _normalize_optional_http_url(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip()
    if not cleaned:
        return None
    parsed = urlsplit(cleaned)
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        raise ValueError("Website must be an absolute HTTP or HTTPS URL.")
    return cleaned


def _normalize_categories(values: list[str]) -> list[str]:
    cleaned: list[str] = []
    seen: set[str] = set()
    for item in values:
        text = item.strip()
        if text and text.lower() not in seen:
            seen.add(text.lower())
            cleaned.append(text)
    return cleaned


class ProviderRegistrationCreate(APIModel):
    full_name: str = Field(min_length=2, max_length=150)
    organization_name: str = Field(min_length=2, max_length=255)
    email: EmailStr
    contact_email: EmailStr | None = None
    phone: str = Field(min_length=7, max_length=30)
    password: str = Field(min_length=8, max_length=128)
    website: str | None = Field(default=None, max_length=255)
    provider_type: str = Field(min_length=2, max_length=100)
    categories: list[str] = Field(min_length=1, max_length=20)
    address: str = Field(min_length=5, max_length=2000)
    city: str | None = Field(default=None, max_length=100)
    state: str | None = Field(default=None, max_length=100)
    country: str | None = Field(default=None, max_length=100)
    description: str | None = Field(default=None, max_length=4000)

    @field_validator("website")
    @classmethod
    def validate_website(cls, value: str | None) -> str | None:
        return _normalize_optional_http_url(value)

    @field_validator("categories")
    @classmethod
    def validate_categories(cls, values: list[str]) -> list[str]:
        normalized = _normalize_categories(values)
        if not normalized:
            raise ValueError("At least one opportunity category is required.")
        return normalized


class ProviderUpdate(APIModel):
    organization_name: str | None = Field(default=None, min_length=2, max_length=255)
    phone: str | None = Field(default=None, min_length=7, max_length=30)
    website: str | None = Field(default=None, max_length=255)
    provider_type: str | None = Field(default=None, min_length=2, max_length=100)
    categories: list[str] | None = Field(default=None, max_length=20)
    address: str | None = Field(default=None, min_length=5, max_length=2000)
    city: str | None = Field(default=None, max_length=100)
    state: str | None = Field(default=None, max_length=100)
    country: str | None = Field(default=None, max_length=100)
    description: str | None = Field(default=None, max_length=4000)
    resubmit: bool = False

    @field_validator("website")
    @classmethod
    def validate_website(cls, value: str | None) -> str | None:
        return _normalize_optional_http_url(value)

    @field_validator("categories")
    @classmethod
    def validate_categories(cls, values: list[str] | None) -> list[str] | None:
        if values is None:
            return None
        normalized = _normalize_categories(values)
        if not normalized:
            raise ValueError("At least one opportunity category is required.")
        return normalized


class ProviderVerificationHistoryRead(APIModel):
    id: int
    provider_id: int
    admin_user_id: int
    admin_name: str
    action: str
    previous_status: str | None = None
    new_status: str
    notes: str | None = None
    created_at: datetime


class ProviderRead(APIModel):
    id: int
    organization_name: str
    email: EmailStr
    phone: str
    website: str | None = None
    provider_type: str
    categories: list[str] = Field(default_factory=list)
    address: str
    city: str | None = None
    state: str | None = None
    country: str | None = None
    description: str | None = None
    verification_document_file_name: str | None = None
    verification_document_size_bytes: int | None = None
    status: ProviderStatus
    created_at: datetime
    updated_at: datetime
    latest_review_notes: str | None = None


class ProviderDetailRead(ProviderRead):
    verification_history: list[ProviderVerificationHistoryRead] = Field(default_factory=list)
    opportunities_count: int = 0
    published_opportunities_count: int = 0


class AdminProviderDecision(APIModel):
    notes: str | None = Field(default=None, max_length=2000)


class AdminProviderStatusUpdate(APIModel):
    status: ProviderStatus
    notes: str | None = Field(default=None, max_length=2000)


class ProviderOpportunityCreate(APIModel):
    title: str = Field(min_length=2, max_length=150)
    category: str = Field(min_length=2, max_length=100)
    location: str | None = Field(default=None, max_length=150)
    mode: ProviderOpportunityMode = "Online"
    description: str = Field(min_length=5, max_length=4000)
    eligibility: str | None = Field(default=None, max_length=2000)
    deadline: date | None = None
    status: ProviderOpportunityStatus = "Draft"


class ProviderOpportunityUpdate(APIModel):
    title: str | None = Field(default=None, min_length=2, max_length=150)
    category: str | None = Field(default=None, min_length=2, max_length=100)
    location: str | None = Field(default=None, max_length=150)
    mode: ProviderOpportunityMode | None = None
    description: str | None = Field(default=None, min_length=5, max_length=4000)
    eligibility: str | None = Field(default=None, max_length=2000)
    deadline: date | None = None
    status: ProviderOpportunityStatus | None = None


class ProviderOpportunityRead(APIModel):
    id: int
    provider_id: int
    provider_name: str
    created_by_user_id: int
    title: str
    category: str
    location: str | None = None
    mode: ProviderOpportunityMode
    description: str
    eligibility: str | None = None
    deadline: date | None = None
    status: ProviderOpportunityStatus
    participants_count: int = 0
    participation_status: str | None = None
    created_at: datetime
    updated_at: datetime


class ProviderParticipantRead(APIModel):
    id: int
    opportunity_id: int
    opportunity_title: str
    student_id: int
    student_name: str
    student_email: EmailStr
    student_branch: str | None = None
    college_name: str | None = None
    status: str
    attended: bool
    registered_at: datetime
    completed_at: datetime | None = None
    certificate_reference: str | None = None


class ProviderParticipantUpdate(APIModel):
    status: Literal["Registered", "Attended", "Completed", "Cancelled"] | None = None
    attended: bool | None = None
    certificate_reference: str | None = Field(default=None, max_length=200)
