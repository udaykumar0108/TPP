
from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class RecruiterCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=150)
    email: EmailStr
    phone: str = Field(pattern=r"^[0-9]{10}$")
    designation: str = Field(min_length=2, max_length=150)


class RecruiterUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=150)
    email: EmailStr | None = None
    phone: str | None = Field(default=None, pattern=r"^[0-9]{10}$")
    designation: str | None = Field(default=None, min_length=2, max_length=150)
    is_active: bool | None = None


class RecruiterResponse(BaseModel):
    id: int
    company_id: int
    full_name: str
    email: EmailStr
    phone: str
    designation: str
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
