from datetime import date, time
import re
from typing import Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    field_validator,
    model_validator,
)

JobStatus = Literal["Active", "Closed", "Expired"]


def to_camel(value: str) -> str:
    """Translate Python snake_case names to the camelCase used by the React UI."""
    first, *rest = value.split("_")
    return first + "".join(part.capitalize() for part in rest)


class APIModel(BaseModel):
    """Shared validation/serialization settings for all request and response DTOs."""

    model_config = ConfigDict(
        alias_generator=to_camel,
        from_attributes=True,
        populate_by_name=True,
        str_strip_whitespace=True,
    )


class JobFields(APIModel):
    title: str = Field(min_length=1, max_length=150)
    company: str = Field(min_length=1, max_length=150)
    location: str | None = Field(default=None, max_length=150)
    job_type: str | None = Field(default=None, max_length=50)
    salary: str | None = Field(default=None, max_length=100)
    eligibility: str | None = None
    description: str = Field(min_length=1)
    deadline: date | None = None
    status: JobStatus = "Active"


class JobCreate(APIModel):
    """Strict write payload; older rows can still have nullable optional fields."""

    title: str = Field(min_length=1, max_length=150, description="Job title.")
    company: str = Field(min_length=1, max_length=150, description="Hiring company.")
    location: str = Field(min_length=1, max_length=150)
    job_type: Literal["Full-time", "Part-time", "Internship", "Contract", "Other"]
    salary: str = Field(min_length=1, max_length=100)
    eligibility: str = Field(min_length=1)
    description: str = Field(min_length=1)
    deadline: date = Field(description="Last day to apply (YYYY-MM-DD).")
    status: JobStatus = "Active"


class JobRead(JobFields):
    id: int


class EventFields(APIModel):
    title: str = Field(min_length=1, max_length=200)
    description: str = Field(min_length=1)
    date: date
    time: time
    venue: str = Field(min_length=1, max_length=200)
    type: str = Field(default="Workshop", min_length=1, max_length=50)
    status: Literal["Draft", "Published"] = "Draft"


class EventCreate(EventFields):
    pass


class EventRead(EventFields):
    id: int


class CollegeFields(APIModel):
    college_name: str = Field(min_length=1, max_length=200)
    website: str | None = Field(default=None, max_length=255)
    college_type: str | None = Field(default=None, max_length=100)
    university: str | None = Field(default=None, max_length=200)
    address: str | None = None
    city: str | None = Field(default=None, max_length=100)
    state: str | None = Field(default=None, max_length=100)
    departments: str | None = None
    graduation_years: str | None = Field(default=None, max_length=100)
    placement_contact: str | None = Field(default=None, max_length=150)
    placement_email: EmailStr | None = None
    placement_phone: str | None = Field(default=None, max_length=20)

    @field_validator("placement_email", mode="before")
    @classmethod
    def empty_email_as_none(cls, value: object) -> object:
        """HTML forms submit blank optional fields as empty strings."""
        return None if value == "" else value

    @field_validator("placement_phone", mode="before")
    @classmethod
    def validate_placement_phone(cls, value: object) -> object:
        return _normalize_phone(value)


class CollegeCreate(CollegeFields):
    """College registration requires fields marked required in the TPO forms."""

    college_type: str = Field(min_length=1, max_length=100)
    address: str = Field(min_length=1)
    city: str = Field(min_length=1, max_length=100)
    state: str = Field(min_length=1, max_length=100)


class CollegeRead(CollegeFields):
    id: int


class PlacementContactUpdate(APIModel):
    """Partial update payload; omitted values remain unchanged, null clears a value."""

    placement_contact: str | None = Field(default=None, max_length=150)
    placement_email: EmailStr | None = None
    placement_phone: str | None = Field(default=None, max_length=20)

    @field_validator("placement_contact", mode="before")
    @classmethod
    def empty_contact_as_none(cls, value: object) -> object:
        return None if value == "" else value

    @field_validator("placement_email", mode="before")
    @classmethod
    def empty_email_as_none(cls, value: object) -> object:
        return None if value == "" else value

    @field_validator("placement_phone", mode="before")
    @classmethod
    def validate_placement_phone(cls, value: object) -> object:
        return _normalize_phone(value)

    @model_validator(mode="after")
    def require_a_contact_field(self) -> "PlacementContactUpdate":
        if not self.model_fields_set:
            raise ValueError("Provide at least one placement contact field.")
        return self


class PlacementContactRead(APIModel):
    college_id: int
    placement_contact: str | None
    placement_email: EmailStr | None
    placement_phone: str | None


def _normalize_phone(value: object) -> object:
    """Allow common punctuation but require 7–15 digits."""
    if value is None:
        return None
    if not isinstance(value, str):
        raise ValueError("Phone number must be text.")

    phone = value.strip()
    if not phone:
        return None
    digits = re.sub(r"\D", "", phone)
    if not re.fullmatch(r"\+?[0-9()\-\s]+", phone) or not 7 <= len(digits) <= 15:
        raise ValueError("Enter a valid phone number containing 7–15 digits.")
    return phone


class StudentCreate(APIModel):
    """Roster shape expected by the frontend (`name` and `year`)."""

    name: str = Field(min_length=1, max_length=150)
    email: EmailStr
    department: str = Field(min_length=1, max_length=150)
    year: str = Field(min_length=1, max_length=20)
    phone: str = Field(min_length=1, max_length=30)
    status: Literal["Active", "Inactive"] = "Active"


class StudentRead(StudentCreate):
    id: int


class StudentProfileUpdate(APIModel):
    """Extended profile shape; API names are camelCase, DB fields remain snake_case."""

    full_name: str = Field(min_length=1, max_length=150)
    email: EmailStr
    phone: str = Field(default="", max_length=30)
    date_of_birth: date | None = None
    gender: str | None = Field(default=None, max_length=40)
    address: str | None = None
    college: str | None = Field(default=None, max_length=200)
    department: str = Field(default="", max_length=150)
    graduation_year: str = Field(default="", max_length=20)
    cgpa: str | None = Field(default=None, max_length=20)
    skills: str | None = None
    projects: str | None = None
    certifications: str | None = None
    internship: str | None = None


class StudentProfileRead(StudentProfileUpdate):
    id: int


class TeamMemberCreate(APIModel):
    name: str = Field(min_length=1, max_length=150)
    email: EmailStr
    phone: str = Field(min_length=1, max_length=30)
    role: str = Field(min_length=1, max_length=80)


class TeamMemberRead(TeamMemberCreate):
    id: int


class RegistrationCreate(APIModel):
    """Account registration can include the college created by the TPO form."""

    full_name: str = Field(min_length=1, max_length=150)
    email: EmailStr
    phone: str = Field(min_length=1, max_length=30)
    password: str = Field(min_length=8, max_length=128)
    role: Literal["TPO", "HR"] = "TPO"
    college: CollegeCreate | None = None


class LoginRequest(APIModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserRead(APIModel):
    id: int
    full_name: str
    email: EmailStr
    phone: str
    role: str
    college_id: int | None


class DashboardStats(APIModel):
    total_students: int
    upcoming_events: int
    career_opportunities: int
    unread_notifications: int = 0
