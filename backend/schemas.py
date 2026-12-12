

from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, Literal
from datetime import date, datetime, time


# =====================================================
# MODULE 23 - OPPORTUNITY SCHEMAS
# =====================================================

class OpportunityCreate(BaseModel):
    title: str
    company: str
    location: Optional[str] = None
    type: str
    description: Optional[str] = None
    deadline: date
    provider_id: int

    eligibility_criteria: Optional[str] = None
    eligible_courses: Optional[str] = None
    eligible_branches: Optional[str] = None
    minimum_year: Optional[int] = Field(default=None, ge=1, le=6)
    minimum_cgpa: Optional[float] = Field(default=None, ge=0, le=10)

    registration_open: bool = True


class OpportunityResponse(OpportunityCreate):
    id: int
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


# =====================================================
# MODULE 23 - PARTICIPATION SCHEMAS
# =====================================================

class ParticipationCreate(BaseModel):
    student_id: int
    opportunity_type: str
    opportunity_id: int


class ParticipationStatusUpdate(BaseModel):
    status: Literal["Approved", "Rejected"]


class AttendanceUpdate(BaseModel):
    attendance_status: Literal["Present", "Absent"]


class ParticipationComplete(BaseModel):
    progress: int = Field(default=100, ge=0, le=100)
    certificate_reference: Optional[str] = None
    notes: Optional[str] = None


class ParticipationResponse(BaseModel):
    id: int
    student_id: int
    provider_id: int
    opportunity_type: str
    opportunity_id: int
    status: str
    attendance_status: str
    progress: int
    is_completed: bool
    certificate_reference: Optional[str] = None
    registered_at: Optional[datetime] = None
    reviewed_at: Optional[datetime] = None
    notes: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


# =====================================================
# MODULE 23 - STUDENT PROFILE SCHEMAS
# =====================================================

class StudentProfileCreate(BaseModel):
    student_id: int
    course: str
    branch: str
    year_of_study: int = Field(ge=1, le=6)
    cgpa: float = Field(ge=0, le=10)


class StudentProfileResponse(StudentProfileCreate):
    id: int

    model_config = ConfigDict(from_attributes=True)


# =====================================================
# MODULE 8 - HR INTERVIEW SCHEMAS
# =====================================================

class InterviewCreate(BaseModel):
    candidate: str = Field(min_length=1, max_length=150)
    job_role: str = Field(min_length=1, max_length=150)
    interview_round: str = Field(min_length=1, max_length=100)

    date: date
    start_time: time
    end_time: time

    mode: Literal["Online", "Offline", "Phone"]

    meeting_info: Optional[str] = None

    interviewer: Optional[str] = None
    interviewer_email: Optional[str] = None

    cohort: Optional[str] = None
    notes: Optional[str] = None


class InterviewUpdate(InterviewCreate):
    pass


class InterviewStatusUpdate(BaseModel):
    status: Literal["Scheduled", "Completed", "Cancelled"]


class InterviewResponse(BaseModel):
    id: int
    candidate: str
    job_role: str
    interview_round: str
    date: date
    start_time: time
    end_time: time
    mode: str
    meeting_info: Optional[str] = None
    interviewer: Optional[str] = None
    interviewer_email: Optional[str] = None
    cohort: Optional[str] = None
    status: str
    notes: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)
from datetime import date, datetime, time
from decimal import Decimal
import re
from typing import Literal
from urllib.parse import urlsplit

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    field_validator,
    model_validator,
)

VerificationStatus = Literal["Pending", "Verified", "Rejected", "Corrections Required"]
JobStatus = Literal["Draft", "Active", "Closed", "Expired"]
JobWriteStatus = Literal["Draft", "Active", "Closed"]
JobType = Literal[
    "Full-time",
    "Part-time",
    "Internship",
    "Contract",
    "Graduate Trainee",
    "Apprenticeship",
    "Other",
]
ApplicationStatus = Literal[
    "Applied",
    "Under Review",
    "Shortlisted",
    "Interview",
    "Offered",
    "Accepted",
    "Rejected",
    "Withdrawn",
    "Declined",
]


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
    category: str | None = Field(default=None, max_length=100)
    work_mode: Literal["On-site", "Hybrid", "Remote"] | None = None
    salary_currency: str | None = Field(default=None, min_length=3, max_length=3)
    required_skills: list[str] = Field(default_factory=list)
    required_branches: list[str] = Field(default_factory=list)
    graduation_years: list[str] = Field(default_factory=list)
    min_cgpa: Decimal | None = None
    max_backlogs: int | None = None
    min_experience_years: Decimal | None = None
    max_experience_years: Decimal | None = None
    experience_level: Literal["Any", "Fresher", "Experienced"] = "Any"
    recruitment_type: Literal["Campus", "Off-campus", "Both"] = "Both"
    is_walk_in: bool = False
    application_url: str | None = None


class JobCreate(APIModel):
    """Validated write payload for drafts and published job openings."""

    title: str = Field(min_length=1, max_length=150, description="Job title.")
    company: str = Field(min_length=1, max_length=150, description="Hiring company.")
    location: str | None = Field(default=None, max_length=150)
    job_type: JobType | None = None
    salary: str | None = Field(default=None, max_length=100)
    eligibility: str | None = None
    description: str = Field(min_length=1)
    deadline: date | None = Field(default=None, description="Last day to apply (YYYY-MM-DD).")
    status: JobWriteStatus = "Draft"
    category: str | None = Field(default=None, max_length=100)
    work_mode: Literal["On-site", "Hybrid", "Remote"] | None = None
    salary_currency: str | None = Field(default="INR", min_length=3, max_length=3)
    required_skills: list[str] = Field(default_factory=list, max_length=50)
    required_branches: list[str] = Field(default_factory=list, max_length=100)
    graduation_years: list[str] = Field(default_factory=list, max_length=50)
    min_cgpa: Decimal | None = Field(default=None, ge=0, le=10)
    max_backlogs: int | None = Field(default=None, ge=0)
    min_experience_years: Decimal | None = Field(default=None, ge=0)
    max_experience_years: Decimal | None = Field(default=None, ge=0)
    experience_level: Literal["Any", "Fresher", "Experienced"] = "Any"
    recruitment_type: Literal["Campus", "Off-campus", "Both"] = "Both"
    is_walk_in: bool = False
    application_url: str | None = Field(default=None, max_length=2048)
    target_college_ids: list[int] = Field(default_factory=list, max_length=200)

    @field_validator("salary_currency")
    @classmethod
    def normalize_currency(cls, value: str | None) -> str | None:
        if value is None:
            return None
        currency = value.upper()
        if not re.fullmatch(r"[A-Z]{3}", currency):
            raise ValueError("Salary currency must be a three-letter currency code.")
        return currency

    @field_validator("required_skills", "required_branches", "graduation_years")
    @classmethod
    def normalize_string_lists(cls, values: list[str]) -> list[str]:
        return list(dict.fromkeys(value.strip() for value in values if value.strip()))

    @field_validator("application_url")
    @classmethod
    def validate_application_url(cls, value: str | None) -> str | None:
        if value is None or value == "":
            return None
        parsed = urlsplit(value)
        if parsed.scheme not in {"http", "https"} or not parsed.netloc:
            raise ValueError("Application URL must be an absolute HTTP or HTTPS URL.")
        return value

    @model_validator(mode="after")
    def validate_job_rules(self) -> "JobCreate":
        if self.status == "Active":
            required_fields = {
                "location": self.location,
                "jobType": self.job_type,
                "workMode": self.work_mode,
                "deadline": self.deadline,
            }
            missing = [field for field, value in required_fields.items() if not value]
            if missing:
                raise ValueError(
                    "Published jobs require " + ", ".join(missing) + "."
                )
        if (
            self.min_experience_years is not None
            and self.max_experience_years is not None
            and self.min_experience_years > self.max_experience_years
        ):
            raise ValueError("Minimum experience cannot exceed maximum experience.")
        if self.experience_level == "Fresher" and (self.min_experience_years or 0) > 0:
            raise ValueError("Fresher jobs cannot require minimum experience.")
        return self


class JobPatch(APIModel):
    title: str | None = Field(default=None, min_length=1, max_length=150)
    company: str | None = Field(default=None, min_length=1, max_length=150)
    location: str | None = Field(default=None, max_length=150)
    job_type: JobType | None = None
    salary: str | None = Field(default=None, max_length=100)
    eligibility: str | None = None
    description: str | None = Field(default=None, min_length=1)
    deadline: date | None = None
    status: JobWriteStatus | None = None
    category: str | None = Field(default=None, max_length=100)
    work_mode: Literal["On-site", "Hybrid", "Remote"] | None = None
    salary_currency: str | None = Field(default=None, min_length=3, max_length=3)
    required_skills: list[str] | None = Field(default=None, max_length=50)
    required_branches: list[str] | None = Field(default=None, max_length=100)
    graduation_years: list[str] | None = Field(default=None, max_length=50)
    min_cgpa: Decimal | None = Field(default=None, ge=0, le=10)
    max_backlogs: int | None = Field(default=None, ge=0)
    min_experience_years: Decimal | None = Field(default=None, ge=0)
    max_experience_years: Decimal | None = Field(default=None, ge=0)
    experience_level: Literal["Any", "Fresher", "Experienced"] | None = None
    recruitment_type: Literal["Campus", "Off-campus", "Both"] | None = None
    is_walk_in: bool | None = None
    application_url: str | None = Field(default=None, max_length=2048)
    target_college_ids: list[int] | None = Field(default=None, max_length=200)


class JobRead(JobFields):
    id: int
    college_id: int | None
    created_at: datetime
    target_college_ids: list[int] = Field(default_factory=list)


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
    college_id: int | None


class CollegeFields(APIModel):
    college_name: str = Field(min_length=1, max_length=200)
    college_code: str | None = Field(default=None, max_length=50)
    institution_email: EmailStr | None = None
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
    """Fields required to register or update a college placement profile."""

    college_type: str = Field(min_length=1, max_length=100)
    university: str = Field(min_length=1, max_length=200)
    address: str = Field(min_length=1)
    city: str = Field(min_length=1, max_length=100)
    state: str = Field(min_length=1, max_length=100)
    departments: str = Field(min_length=1)
    graduation_years: str = Field(min_length=1, max_length=100)
    placement_contact: str = Field(min_length=1, max_length=150)
    placement_email: EmailStr
    placement_phone: str = Field(min_length=1, max_length=20)


class CollegeRegistrationCreate(CollegeCreate):
    """Fields required to register a TPO account and its college."""


class CollegeRead(CollegeFields):
    id: int
    organization_verification_status: VerificationStatus = "Pending"
    identity_review_required: bool = False
    logo_file_name: str | None = None
    logo_content_type: str | None = None
    logo_size_bytes: int | None = None
    verification_document_file_name: str | None = None
    verification_document_content_type: str | None = None
    verification_document_size_bytes: int | None = None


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
    backlog_count: int | None = Field(default=None, ge=0)
    experience_years: Decimal | None = Field(default=None, ge=0)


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
    backlog_count: int | None = Field(default=None, ge=0)
    experience_years: Decimal | None = Field(default=None, ge=0)


class StudentProfileRead(StudentProfileUpdate):
    id: int


class TeamMemberCreate(APIModel):
    name: str = Field(min_length=1, max_length=150)
    email: EmailStr
    phone: str = Field(min_length=1, max_length=30)
    role: Literal[
        "Placement Officer", "Coordinator", "Faculty", "Assistant"
    ]


class TeamMemberRead(APIModel):
    id: int
    name: str
    email: EmailStr
    phone: str
    role: str


class CompanyRegistrationCreate(APIModel):
    company_name: str = Field(min_length=1, max_length=255)
    website: str = Field(min_length=1, max_length=255)
    industry: str = Field(min_length=1, max_length=150)
    company_size: str | None = Field(default=None, max_length=100)
    headquarters: str = Field(min_length=1, max_length=255)
    country: str = Field(min_length=1, max_length=100)
    recruitment_email: EmailStr


class RegistrationCreate(APIModel):
    """Account registration can include the college created by the TPO form."""

    full_name: str = Field(min_length=1, max_length=150)
    email: EmailStr
    phone: str = Field(min_length=1, max_length=30)
    password: str = Field(min_length=8, max_length=128)
    role: Literal["TPO", "HR", "Student"] = "TPO"
    designation: str | None = Field(default=None, max_length=150)
    college: CollegeRegistrationCreate | None = None
    company: CompanyRegistrationCreate | None = None
    registration_key: str | None = Field(default=None, min_length=1, max_length=256)

    @model_validator(mode="after")
    def require_tpo_designation(self) -> "RegistrationCreate":
        if self.role == "TPO" and not self.designation:
            raise ValueError("TPO designation is required.")
        if self.role == "HR" and (not self.designation or self.company is None):
            raise ValueError("HR registration requires designation and company details.")
        if self.role != "TPO" and self.college is not None:
            raise ValueError("Only TPO registration may include college information.")
        if self.role != "HR" and self.company is not None:
            raise ValueError("Only HR registration may include company information.")
        return self
class LoginRequest(APIModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserRead(APIModel):
    id: int
    full_name: str
    email: EmailStr
    phone: str
    role: str
    designation: str | None = None
    college_id: int | None
    company_id: int | None = None
    account_status: str = "Active"
    is_active: bool = True
    email_verification_status: VerificationStatus = "Pending"
    organization_verification_status: VerificationStatus | None = None


class TokenResponse(APIModel):
    access_token: str
    token_type: Literal["bearer"] = "bearer"
    expires_in: int
    user: UserRead
    refresh_token: str | None = None


class RefreshRequest(APIModel):
    refresh_token: str = Field(min_length=32, max_length=256)


class LogoutRequest(APIModel):
    refresh_token: str | None = Field(default=None, min_length=32, max_length=256)


class EmailTokenRequest(APIModel):
    token: str = Field(min_length=16, max_length=256)


class EmailRequest(APIModel):
    email: EmailStr


class PasswordResetRequest(APIModel):
    token: str = Field(min_length=16, max_length=256)
    new_password: str = Field(min_length=8, max_length=128)


class VerificationDecision(APIModel):
    notes: str | None = Field(default=None, min_length=5, max_length=2000)


class PlatformSettingsUpdate(APIModel):
    platform_name: str | None = Field(default=None, min_length=2, max_length=150)
    support_email: EmailStr | None = None
    support_phone: str | None = Field(default=None, max_length=20)
    website_url: str | None = Field(default=None, max_length=255)
    student_registration_enabled: bool | None = None
    tpo_registration_enabled: bool | None = None
    hr_registration_enabled: bool | None = None
    require_email_verification: bool | None = None
    require_student_approval: bool | None = None
    require_tpo_hr_approval: bool | None = None
    minimum_password_length: int | None = Field(default=None, ge=8, le=128)
    access_token_expiry_minutes: int | None = Field(default=None, ge=5, le=1440)
    refresh_token_expiry_days: int | None = Field(default=None, ge=1, le=90)
    email_notifications_enabled: bool | None = None
    in_app_notifications_enabled: bool | None = None
    maintenance_mode: bool | None = None
    maintenance_message: str | None = Field(default=None, max_length=2000)

    @model_validator(mode="after")
    def require_update_fields(self) -> "PlatformSettingsUpdate":
        if not self.model_fields_set:
            raise ValueError("Provide at least one setting to update.")
        return self


class PlatformSettingsRead(APIModel):
    id: int
    platform_name: str
    support_email: EmailStr | None
    support_phone: str | None
    website_url: str | None
    student_registration_enabled: bool
    tpo_registration_enabled: bool
    hr_registration_enabled: bool
    require_email_verification: bool
    require_student_approval: bool
    require_tpo_hr_approval: bool
    minimum_password_length: int
    access_token_expiry_minutes: int
    refresh_token_expiry_days: int
    email_notifications_enabled: bool
    in_app_notifications_enabled: bool
    maintenance_mode: bool
    maintenance_message: str | None
    updated_at: datetime


class AdminCompanyRead(APIModel):
    id: int
    company_name: str
    website: str
    industry: str
    recruitment_email: EmailStr
    company_size: str | None
    headquarters: str
    country: str
    status: str
    verification_document_file_name: str | None
    created_at: datetime


class VerificationHistoryRead(APIModel):
    id: int
    action: str
    previous_status: str | None
    new_status: str
    notes: str | None
    admin_user_id: int
    admin_name: str
    created_at: datetime


class AdminDashboardStats(APIModel):
    total_users: int
    total_colleges: int
    pending_colleges: int
    total_companies: int
    pending_companies: int
    active_students: int


class DashboardStats(APIModel):
    total_students: int
    upcoming_events: int
    career_opportunities: int
    active_jobs: int = 0
    total_applications: int = 0
    shortlisted_applications: int = 0
    recorded_placements: int = 0
    unread_notifications: int = 0


class SavedOpportunityCreate(APIModel):
    job_id: int = Field(gt=0)


class SavedOpportunityRead(APIModel):
    id: int
    job_id: int
    created_at: datetime
    job: JobRead


class JobApplicationCreate(APIModel):
    job_id: int = Field(gt=0)
    cover_letter: str | None = Field(default=None, max_length=10000)


class JobApplicationStatusUpdate(APIModel):
    status: Literal[
        "Under Review",
        "Shortlisted",
        "Interview",
        "Offered",
        "Accepted",
        "Rejected",
        "Declined",
    ]


class JobApplicationRead(APIModel):
    id: int
    job_id: int
    student_id: int
    status: ApplicationStatus
    cover_letter: str | None
    applied_at: datetime
    updated_at: datetime
    student_name: str
    student_email: EmailStr
    department: str
    graduation_year: str
    job_title: str | None = None
    company: str | None = None


class JobApplicationStatusHistoryRead(APIModel):
    id: int
    application_id: int
    previous_status: str | None
    status: ApplicationStatus
    changed_by_user_id: int
    changed_at: datetime
