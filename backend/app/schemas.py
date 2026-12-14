from datetime import datetime
from typing import Generic, TypeVar

from pydantic import BaseModel, ConfigDict, Field

from app.models import AttendanceStatus, OpportunityType, ParticipationStatus


class OpportunityCreate(BaseModel):
    opportunity_type: OpportunityType
    title: str = Field(min_length=2, max_length=200)
    description: str = Field(min_length=2)
    category: str | None = Field(default=None, max_length=100)
    location: str | None = Field(default=None, max_length=200)
    tags: list[str] = Field(default_factory=list, max_length=50)
    starts_at: datetime | None = None
    registration_deadline: datetime | None = None
    requires_approval: bool = False


class OpportunityRead(BaseModel):
    id: int
    provider_id: int
    opportunity_type: OpportunityType
    title: str
    description: str
    category: str | None
    location: str | None
    tags: list[str]
    starts_at: datetime | None
    registration_deadline: datetime | None
    requires_approval: bool
    is_published: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ParticipationRead(BaseModel):
    id: int
    student_id: int
    opportunity_id: int
    status: ParticipationStatus
    attendance: AttendanceStatus | None
    progress: float
    certificate_reference: str | None
    registered_at: datetime
    updated_at: datetime
    opportunity: OpportunityRead

    model_config = ConfigDict(from_attributes=True)


class ParticipationStatusUpdate(BaseModel):
    status: ParticipationStatus


class AttendanceUpdate(BaseModel):
    attendance: AttendanceStatus


class ProgressUpdate(BaseModel):
    progress: float = Field(ge=0, le=100)


class CertificateUpdate(BaseModel):
    certificate_reference: str = Field(min_length=1, max_length=500)


class NotificationRead(BaseModel):
    id: int
    title: str
    message: str
    notification_type: str
    link_type: str | None
    link_id: int | None
    read_at: datetime | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


T = TypeVar("T")


class Page(BaseModel, Generic[T]):
    items: list[T]
    page: int
    page_size: int
    total: int
