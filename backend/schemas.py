

from datetime import date, datetime, time
from decimal import Decimal
import re
from typing import Literal, Optional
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
    degree: str | None = None
    recruitment_stages: list[str] = Field(default_factory=list)
    contact_information: str | None = None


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
    degree: str | None = Field(default=None, max_length=150)
    recruitment_stages: list[str] = Field(default_factory=list, max_length=25)
    contact_information: str | None = Field(default=None, max_length=255)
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

    @field_validator("required_skills", "required_branches", "graduation_years", "recruitment_stages")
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
    degree: str | None = Field(default=None, max_length=150)
    recruitment_stages: list[str] | None = Field(default=None, max_length=25)
    contact_information: str | None = Field(default=None, max_length=255)
    target_college_ids: list[int] | None = Field(default=None, max_length=200)


class JobRead(JobFields):
    id: int
    college_id: int | None
    recruiter_id: int | None = None
    created_at: datetime
    target_college_ids: list[int] = Field(default_factory=list)


class EventFields(APIModel):
    title: str = Field(min_length=1, max_length=200)
    description: str = Field(min_length=1)
    date: date
    time: time
    venue: str = Field(min_length=1, max_length=200)
    type: str = Field(default="Workshop", min_length=1, max_length=50)
    status: Literal["Draft", "Published", "Cancelled"] = "Draft"
    category: str | None = Field(default=None, max_length=50)
    mode: Literal["Online", "Offline", "Hybrid"] | None = None
    meeting_link: str | None = Field(default=None, max_length=2048)
    registration_deadline: date | None = None
    seat_limit: int | None = Field(default=None, ge=1)
    eligibility: str | None = None
    organizer: str | None = Field(default=None, max_length=150)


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
    """Allow common punctuation but require 7â€“15 digits."""
    if value is None:
        return None
    if not isinstance(value, str):
        raise ValueError("Phone number must be text.")

    phone = value.strip()
    if not phone:
        return None
    digits = re.sub(r"\D", "", phone)
    if not re.fullmatch(r"\+?[0-9()\-\s]+", phone) or not 7 <= len(digits) <= 15:
        raise ValueError("Enter a valid phone number containing 7â€“15 digits.")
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
    resume_file_name: str | None = None
    resume_content_type: str | None = None
    resume_size_bytes: int | None = None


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
    provider_id: int | None = None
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
    total_providers: int = 0
    pending_providers: int = 0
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


class InterviewCreate(APIModel):
    application_id: int = Field(gt=0)
    round_name: str = Field(min_length=1, max_length=150)
    starts_at: datetime
    ends_at: datetime | None = None
    mode: Literal["Online", "Offline", "Phone"]
    meeting_details: str | None = Field(default=None, max_length=2048)
    interviewer: str | None = Field(default=None, max_length=200)
    notes: str | None = Field(default=None, max_length=5000)

    @model_validator(mode="after")
    def validate_times(self) -> "InterviewCreate":
        if self.ends_at is not None and self.ends_at <= self.starts_at:
            raise ValueError("Interview end time must be after start time.")
        return self


class InterviewUpdate(APIModel):
    round_name: str | None = Field(default=None, min_length=1, max_length=150)
    starts_at: datetime | None = None
    ends_at: datetime | None = None
    mode: Literal["Online", "Offline", "Phone"] | None = None
    meeting_details: str | None = Field(default=None, max_length=2048)
    interviewer: str | None = Field(default=None, max_length=200)
    notes: str | None = Field(default=None, max_length=5000)


class InterviewRead(APIModel):
    id: int
    application_id: int
    student_id: int
    student_name: str
    roll_number: str | None = None
    job_title: str
    company_name: str
    round_name: str
    starts_at: datetime
    ends_at: datetime | None
    mode: str
    meeting_details: str | None
    interviewer: str | None
    notes: str | None
    status: Literal["SCHEDULED", "RESCHEDULED", "COMPLETED", "CANCELLED"]


ConnectionStatus = Literal["PENDING", "ACCEPTED", "REJECTED", "CANCELLED", "INACTIVE"]


class ConnectionCreate(APIModel):
    college_id: int = Field(gt=0)
    message: str | None = Field(default=None, max_length=2000)


class ConnectionDecision(APIModel):
    message: str | None = Field(default=None, max_length=2000)


class OrganizationCollegeRead(APIModel):
    id: int
    college_name: str
    college_code: str | None = None
    institution_email: str | None = None
    website: str | None = None
    college_type: str | None = None
    university: str | None = None
    address: str | None = None
    city: str | None = None
    state: str | None = None
    departments: str | None = None
    graduation_years: str | None = None
    placement_contact: str | None = None
    placement_email: str | None = None
    placement_phone: str | None = None
    organization_verification_status: str
    connection_id: int | None = None
    connection_status: ConnectionStatus | None = None


class OrganizationCompanyRead(APIModel):
    id: int
    company_name: str
    website: str
    industry: str
    recruitment_email: EmailStr
    company_size: str | None = None
    headquarters: str
    country: str
    status: str
    connection_id: int | None = None
    connection_status: ConnectionStatus | None = None


class ConnectionRead(APIModel):
    id: int
    company_id: int
    college_id: int
    initiated_by_user_id: int
    initiated_by_name: str | None = None
    decision_by_user_id: int | None = None
    decision_by_name: str | None = None
    message: str | None = None
    decision_notes: str | None = None
    status: ConnectionStatus
    requested_at: datetime
    decided_at: datetime | None = None
    cancelled_at: datetime | None = None
    created_at: datetime
    updated_at: datetime
    company_name: str
    company_industry: str
    company_headquarters: str
    company_country: str
    company_website: str
    company_recruitment_email: str
    company_size: str | None = None
    company_status: str
    college_name: str
    college_city: str | None = None
    college_state: str | None = None
    college_type: str | None = None
    college_university: str | None = None
    college_website: str | None = None
    college_departments: str | None = None
    college_graduation_years: str | None = None
    college_placement_contact: str | None = None
    college_placement_email: str | None = None
    college_placement_phone: str | None = None
    college_verification_status: str


LiveProjectStatus = Literal["Draft", "Published", "In Progress", "Completed", "Archived"]
ProjectApplicationStatus = Literal["Pending", "Selected", "Rejected", "Withdrawn"]
ProjectTaskStatus = Literal["To Do", "In Progress", "In Review", "Done"]
ProjectTaskPriority = Literal["Low", "Medium", "High"]
ProjectDeliverableStatus = Literal["Submitted", "Approved", "Changes Requested", "Rejected"]


class LiveProjectCreate(APIModel):
    title: str = Field(min_length=2, max_length=200)
    client_name: str = Field(min_length=2, max_length=150)
    domain: str = Field(min_length=2, max_length=120)
    business_description: str = Field(min_length=1)
    scope: str = Field(min_length=1)
    deliverables_summary: str = Field(min_length=1)
    technologies: list[str] = Field(default_factory=list, max_length=50)
    duration: str = Field(min_length=1, max_length=80)
    team_size: int = Field(default=4, ge=1, le=50)
    required_roles: list[str] = Field(default_factory=list, max_length=30)
    mentor_name: str | None = Field(default=None, max_length=150)
    mentor_email: EmailStr | None = None
    deadline: date | None = None
    status: LiveProjectStatus = "Draft"

    @field_validator("mentor_email", mode="before")
    @classmethod
    def empty_mentor_email(cls, value: object) -> object:
        return None if value == "" else value

    @field_validator("technologies", "required_roles")
    @classmethod
    def clean_string_lists(cls, values: list[str]) -> list[str]:
        return list(dict.fromkeys(v.strip() for v in values if v.strip()))


class LiveProjectUpdate(APIModel):
    title: str | None = Field(default=None, min_length=2, max_length=200)
    client_name: str | None = Field(default=None, min_length=2, max_length=150)
    domain: str | None = Field(default=None, min_length=2, max_length=120)
    business_description: str | None = Field(default=None, min_length=1)
    scope: str | None = Field(default=None, min_length=1)
    deliverables_summary: str | None = Field(default=None, min_length=1)
    technologies: list[str] | None = Field(default=None, max_length=50)
    duration: str | None = Field(default=None, min_length=1, max_length=80)
    team_size: int | None = Field(default=None, ge=1, le=50)
    required_roles: list[str] | None = Field(default=None, max_length=30)
    mentor_name: str | None = Field(default=None, max_length=150)
    mentor_email: EmailStr | None = None
    deadline: date | None = None
    status: LiveProjectStatus | None = None
    completion_percentage: int | None = Field(default=None, ge=0, le=100)

    @field_validator("mentor_email", mode="before")
    @classmethod
    def empty_mentor_email(cls, value: object) -> object:
        return None if value == "" else value


class LiveProjectRead(APIModel):
    id: int
    title: str
    client_name: str
    domain: str
    business_description: str
    scope: str
    deliverables_summary: str
    technologies: list[str] = Field(default_factory=list)
    duration: str
    team_size: int
    required_roles: list[str] = Field(default_factory=list)
    mentor_name: str | None = None
    mentor_email: str | None = None
    company_id: int | None = None
    college_id: int | None = None
    owner_user_id: int
    owner_name: str | None = None
    status: LiveProjectStatus
    completion_percentage: int
    deadline: date | None = None
    created_at: datetime
    updated_at: datetime
    application_count: int = 0
    team_count: int = 0
    my_application_status: ProjectApplicationStatus | None = None
    is_team_member: bool = False
    can_manage: bool = False


class ProjectApplicationCreate(APIModel):
    preferred_role: str | None = Field(default=None, max_length=100)
    statement: str | None = Field(default=None, max_length=2000)


class ProjectApplicationRead(APIModel):
    id: int
    project_id: int
    student_id: int
    student_user_id: int
    student_name: str
    student_email: str
    department: str
    graduation_year: str
    cgpa: str | None = None
    skills: str | None = None
    preferred_role: str | None = None
    statement: str | None = None
    status: ProjectApplicationStatus
    applied_at: datetime
    reviewed_at: datetime | None = None


class ProjectTeamSelectionItem(APIModel):
    student_id: int = Field(gt=0)
    role_title: str = Field(min_length=1, max_length=100)


class ProjectTeamSelectionRequest(APIModel):
    members: list[ProjectTeamSelectionItem] = Field(min_length=1, max_length=50)


class ProjectTeamMemberRead(APIModel):
    id: int
    project_id: int
    student_id: int
    student_user_id: int
    student_name: str
    student_email: str
    department: str
    graduation_year: str
    role_title: str
    joined_at: datetime


class ProjectTaskCreate(APIModel):
    project_id: int = Field(gt=0)
    title: str = Field(min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=4000)
    assigned_to_student_id: int | None = Field(default=None, gt=0)
    priority: ProjectTaskPriority = "Medium"
    due_date: date | None = None


class ProjectTaskUpdate(APIModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=4000)
    assigned_to_student_id: int | None = Field(default=None, gt=0)
    status: ProjectTaskStatus | None = None
    priority: ProjectTaskPriority | None = None
    due_date: date | None = None


class ProjectTaskRead(APIModel):
    id: int
    project_id: int
    title: str
    description: str | None = None
    assigned_to_student_id: int | None = None
    assignee_name: str | None = None
    status: ProjectTaskStatus
    priority: ProjectTaskPriority
    due_date: date | None = None
    created_by_user_id: int
    created_at: datetime
    updated_at: datetime


class ProjectProgressCreate(APIModel):
    project_id: int = Field(gt=0)
    summary: str = Field(min_length=1, max_length=4000)
    completion_percentage: int = Field(ge=0, le=100)
    blockers: str | None = Field(default=None, max_length=2000)


class ProjectProgressRead(APIModel):
    id: int
    project_id: int
    author_user_id: int
    author_name: str
    summary: str
    completion_percentage: int
    blockers: str | None = None
    created_at: datetime


class ProjectDeliverableCreate(APIModel):
    project_id: int = Field(gt=0)
    title: str = Field(min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=4000)
    submission_url: str = Field(min_length=1, max_length=2048)

    @field_validator("submission_url")
    @classmethod
    def validate_submission_url(cls, value: str) -> str:
        parsed = urlsplit(value)
        if parsed.scheme not in {"http", "https"} or not parsed.netloc:
            raise ValueError("Submission URL must be an absolute HTTP or HTTPS URL.")
        return value


class ProjectDeliverableReview(APIModel):
    status: Literal["Approved", "Changes Requested", "Rejected"]
    feedback: str | None = Field(default=None, max_length=4000)


class ProjectDeliverableRead(APIModel):
    id: int
    project_id: int
    submitted_by_user_id: int
    submitted_by_name: str
    title: str
    description: str | None = None
    submission_url: str
    status: ProjectDeliverableStatus
    feedback: str | None = None
    reviewed_by_user_id: int | None = None
    reviewed_by_name: str | None = None
    submitted_at: datetime
    reviewed_at: datetime | None = None


class ProjectWorkspaceRead(APIModel):
    project: LiveProjectRead
    team: list[ProjectTeamMemberRead]
    tasks: list[ProjectTaskRead]
    progress_updates: list[ProjectProgressRead]
    deliverables: list[ProjectDeliverableRead]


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


# =====================================================
# MODULE 18 - SHARED STUDENT PROFILE SCHEMAS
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
# MODULE 18 - TRAINING PROGRAM SCHEMAS
# =====================================================

class TrainingProgramCreate(BaseModel):
    title: str = Field(min_length=1, max_length=150)
    provider: str = Field(min_length=1, max_length=150)
    description: Optional[str] = None
    domain: str = Field(min_length=1, max_length=100)
    technologies: Optional[str] = None
    mode: Literal["Online", "Offline", "Hybrid"]
    duration: str = Field(min_length=1, max_length=100)
    schedule: Optional[str] = None
    fee: Optional[float] = Field(default=None, ge=0)
    eligibility: Optional[str] = None
    enrollment_deadline: date
    provider_id: int
    is_published: bool = False


class TrainingProgramUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=150)
    provider: Optional[str] = Field(default=None, min_length=1, max_length=150)
    description: Optional[str] = None
    domain: Optional[str] = Field(default=None, min_length=1, max_length=100)
    technologies: Optional[str] = None
    mode: Optional[Literal["Online", "Offline", "Hybrid"]] = None
    duration: Optional[str] = Field(default=None, min_length=1, max_length=100)
    schedule: Optional[str] = None
    fee: Optional[float] = Field(default=None, ge=0)
    eligibility: Optional[str] = None
    enrollment_deadline: Optional[date] = None
    is_published: Optional[bool] = None


class TrainingProgramResponse(TrainingProgramCreate):
    id: int
    created_at: Optional[datetime] = None
    model_config = ConfigDict(from_attributes=True)


# =====================================================
# MODULE 18 - TRAINING ENROLLMENT SCHEMAS
# =====================================================

class TrainingEnrollmentCreate(BaseModel):
    student_id: int


class TrainingEnrollmentResponse(BaseModel):
    id: int
    student_id: int
    provider_id: int
    training_program_id: int
    status: str
    progress: int
    is_completed: bool
    enrolled_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    notes: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)


class TrainingProgressUpdate(BaseModel):
    progress: int = Field(ge=0, le=100)
    notes: Optional[str] = None


# =====================================================
# MODULE 18 - TRAINING ATTENDANCE SCHEMAS
# =====================================================

class TrainingAttendanceCreate(BaseModel):
    attendance_date: date
    session_name: str = Field(default="General", max_length=150)
    attendance_status: Literal["Present", "Absent"]
    notes: Optional[str] = None


class TrainingAttendanceResponse(BaseModel):
    id: int
    enrollment_id: int
    student_id: int
    provider_id: int
    attendance_date: date
    session_name: str
    attendance_status: str
    notes: Optional[str] = None
    created_at: Optional[datetime] = None
    model_config = ConfigDict(from_attributes=True)


# =====================================================
# MODULE 18 - TRAINING COMPLETION SCHEMAS
# =====================================================

class TrainingComplete(BaseModel):
    notes: Optional[str] = None
    issue_certificate: bool = True
    certificate_reference: Optional[str] = Field(
        default=None,
        min_length=1,
        max_length=200
    )
    certificate_url: Optional[str] = None


# =====================================================
# MODULE 18 - CERTIFICATE SCHEMAS
# =====================================================

class TrainingCertificateResponse(BaseModel):
    id: int
    enrollment_id: int
    student_id: int
    provider_id: int
    training_program_id: int
    certificate_reference: str
    certificate_url: Optional[str] = None
    issued_at: Optional[datetime] = None
    model_config = ConfigDict(from_attributes=True)


# =====================================================
# MODULE 19 - MENTOR SCHEMAS
# =====================================================

class MentorCreate(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    designation: Optional[str] = Field(default=None, max_length=150)
    expertise: str = Field(min_length=1, max_length=200)
    experience: str = Field(min_length=1, max_length=100)
    email: EmailStr
    bio: Optional[str] = None
    services: Optional[str] = None


class MentorUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=150)
    designation: Optional[str] = Field(default=None, max_length=150)
    expertise: Optional[str] = Field(default=None, min_length=1, max_length=200)
    experience: Optional[str] = Field(default=None, min_length=1, max_length=100)
    email: Optional[EmailStr] = None
    bio: Optional[str] = None
    services: Optional[str] = None
    is_active: Optional[bool] = None


class MentorResponse(BaseModel):
    id: int
    name: str
    designation: Optional[str] = None
    expertise: str
    experience: str
    email: str
    bio: Optional[str] = None
    services: Optional[str] = None
    is_active: bool
    created_at: Optional[datetime] = None
    model_config = ConfigDict(from_attributes=True)


# =====================================================
# MODULE 19 - MENTOR AVAILABILITY SCHEMAS
# =====================================================

class MentorAvailabilityCreate(BaseModel):
    slot_time: str = Field(min_length=1, max_length=30)


class MentorAvailabilityResponse(BaseModel):
    id: int
    mentor_id: int
    slot_time: str
    is_available: bool
    model_config = ConfigDict(from_attributes=True)


# =====================================================
# MODULE 19 - MENTORSHIP REQUEST SCHEMAS
# =====================================================

class MentorshipRequestCreate(BaseModel):
    mentor_id: int
    student_name: str = Field(min_length=1, max_length=150)
    session_date: date
    session_time: str = Field(min_length=1, max_length=30)
    topic: str = Field(min_length=1)


class MentorshipRequestUpdate(BaseModel):
    session_date: date
    session_time: str = Field(min_length=1, max_length=30)


class MentorshipStatusUpdate(BaseModel):
    status: Literal[
        "Confirmed",
        "Rejected",
        "Cancelled",
        "Completed"
    ]


class MentorshipRequestResponse(BaseModel):
    id: int
    mentor_id: int
    student_name: str
    session_date: date
    session_time: str
    topic: str
    status: str
    created_at: Optional[datetime] = None
    model_config = ConfigDict(from_attributes=True)


# =====================================================
# MODULE 19 - MENTORSHIP FEEDBACK SCHEMAS
# =====================================================

class MentorshipFeedbackCreate(BaseModel):
    request_id: int
    rating: int = Field(ge=1, le=5)
    feedback: str = Field(min_length=1)
    recommendations: Optional[str] = None


class MentorshipFeedbackResponse(BaseModel):
    id: int
    request_id: int
    rating: int
    feedback: str
    recommendations: Optional[str] = None
    created_at: Optional[datetime] = None
    model_config = ConfigDict(from_attributes=True)


# =====================================================
# MODULE 16 - ACADEMIC PROJECT SCHEMAS
# =====================================================

class AcademicProjectCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str = Field(min_length=1)
    domain: str = Field(min_length=1, max_length=150)
    technologies: Optional[str] = None
    required_skills: Optional[str] = None
    team_size: int = Field(ge=1, le=100)
    duration: str = Field(min_length=1, max_length=100)
    eligibility: Optional[str] = None
    mentor: Optional[str] = None
    deliverables: Optional[str] = None
    owner_id: int
    is_published: bool = False


class AcademicProjectUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = None
    domain: Optional[str] = Field(default=None, min_length=1, max_length=150)
    technologies: Optional[str] = None
    required_skills: Optional[str] = None
    team_size: Optional[int] = Field(default=None, ge=1, le=100)
    duration: Optional[str] = Field(default=None, min_length=1, max_length=100)
    eligibility: Optional[str] = None
    mentor: Optional[str] = None
    deliverables: Optional[str] = None
    is_published: Optional[bool] = None
    progress: Optional[int] = Field(default=None, ge=0, le=100)
    status: Optional[Literal["Open", "In Progress", "Completed", "Cancelled"]] = None


class AcademicProjectResponse(BaseModel):
    id: int
    title: str
    description: str
    domain: str
    technologies: Optional[str] = None
    required_skills: Optional[str] = None
    team_size: int
    duration: str
    eligibility: Optional[str] = None
    mentor: Optional[str] = None
    deliverables: Optional[str] = None
    owner_id: int
    is_published: bool
    progress: int
    status: str
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    model_config = ConfigDict(from_attributes=True)


# =====================================================
# MODULE 16 - PROJECT APPLICATION SCHEMAS
# =====================================================

class AcademicProjectApplicationCreate(BaseModel):
    student_id: int
    student_name: str = Field(min_length=1, max_length=150)
    student_email: Optional[EmailStr] = None


class AcademicProjectApplicationResponse(BaseModel):
    id: int
    project_id: int
    student_id: int
    student_name: str
    student_email: Optional[str] = None
    status: str
    applied_at: Optional[datetime] = None
    reviewed_at: Optional[datetime] = None
    notes: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)


class AcademicProjectTeamSelection(BaseModel):
    student_ids: list[int] = Field(min_length=1)


# =====================================================
# MODULE 16 - PROJECT SUBMISSION SCHEMAS
# =====================================================

class AcademicProjectSubmissionCreate(BaseModel):
    student_id: int
    deliverable_title: str = Field(min_length=1, max_length=200)
    description: Optional[str] = None
    submission_url: Optional[str] = None


class AcademicProjectSubmissionUpdate(BaseModel):
    status: Literal["Accepted", "Rejected", "Needs Revision"]
    feedback: Optional[str] = None


class AcademicProjectSubmissionResponse(BaseModel):
    id: int
    project_id: int
    student_id: int
    deliverable_title: str
    description: Optional[str] = None
    submission_url: Optional[str] = None
    status: str
    feedback: Optional[str] = None
    submitted_at: Optional[datetime] = None
    reviewed_at: Optional[datetime] = None
    model_config = ConfigDict(from_attributes=True)


# =====================================================
# MODULE 16 - PROJECT FEEDBACK SCHEMAS
# =====================================================

class AcademicProjectFeedbackCreate(BaseModel):
    student_id: int
    rating: int = Field(ge=1, le=5)
    feedback: str = Field(min_length=1)
    recommendations: Optional[str] = None


class AcademicProjectFeedbackResponse(BaseModel):
    id: int
    project_id: int
    student_id: int
    rating: int
    feedback: str
    recommendations: Optional[str] = None
    created_at: Optional[datetime] = None
    model_config = ConfigDict(from_attributes=True)


# =====================================================
# MODULE 21 - GLOBAL OPPORTUNITY SCHEMAS
# =====================================================

class GlobalOpportunityCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    university: str = Field(min_length=1, max_length=200)
    country: str = Field(min_length=1, max_length=100)
    course: Optional[str] = Field(default=None, max_length=200)
    level: str = Field(min_length=1, max_length=100)
    duration: Optional[str] = Field(default=None, max_length=100)
    cost_display: Optional[str] = Field(default=None, max_length=150)
    scholarship_details: Optional[str] = None
    eligibility: Optional[str] = None
    language_requirements: Optional[str] = None
    application_deadline: Optional[date] = None
    opportunity_type: str = Field(default="Admission", max_length=50)
    description: Optional[str] = None
    official_application_url: str = Field(min_length=1)
    location: Optional[str] = None
    tuition_fee: Optional[float] = Field(default=None, ge=0)
    estimated_cost: Optional[float] = Field(default=None, ge=0)
    currency: str = Field(default="USD", min_length=1, max_length=20)
    provider_id: int
    is_published: bool = True


class GlobalOpportunityUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    university: Optional[str] = Field(default=None, min_length=1, max_length=200)
    country: Optional[str] = Field(default=None, min_length=1, max_length=100)
    course: Optional[str] = Field(default=None, max_length=200)
    level: Optional[str] = Field(default=None, min_length=1, max_length=100)
    duration: Optional[str] = Field(default=None, max_length=100)
    cost_display: Optional[str] = Field(default=None, max_length=150)
    scholarship_details: Optional[str] = None
    eligibility: Optional[str] = None
    language_requirements: Optional[str] = None
    application_deadline: Optional[date] = None
    opportunity_type: Optional[str] = Field(default=None, max_length=50)
    description: Optional[str] = None
    official_application_url: Optional[str] = None
    location: Optional[str] = None
    tuition_fee: Optional[float] = Field(default=None, ge=0)
    estimated_cost: Optional[float] = Field(default=None, ge=0)
    currency: Optional[str] = Field(default=None, min_length=1, max_length=20)
    is_published: Optional[bool] = None


class GlobalOpportunityResponse(BaseModel):
    id: int
    title: str
    university: str
    country: str
    course: Optional[str] = None
    level: str
    duration: Optional[str] = None
    cost_display: Optional[str] = None
    scholarship_details: Optional[str] = None
    eligibility: Optional[str] = None
    language_requirements: Optional[str] = None
    application_deadline: Optional[date] = None
    opportunity_type: str
    description: Optional[str] = None
    official_application_url: str
    location: Optional[str] = None
    tuition_fee: Optional[float] = None
    estimated_cost: Optional[float] = None
    currency: str
    provider_id: int
    is_published: bool
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    model_config = ConfigDict(from_attributes=True)


# =====================================================
# MODULE 21 - STUDENT ENQUIRY SCHEMAS
# =====================================================

class StudentEnquiryCreate(BaseModel):
    opportunity_id: int
    student_id: int
    student_name: str = Field(min_length=1, max_length=150)
    student_email: EmailStr
    phone: Optional[str] = Field(default=None, max_length=30)
    message: str = Field(min_length=1)


class StudentEnquiryResponse(BaseModel):
    id: int
    opportunity_id: int
    student_id: int
    student_name: str
    student_email: str
    phone: Optional[str] = None
    message: str
    status: str
    provider_response: Optional[str] = None
    created_at: Optional[datetime] = None
    model_config = ConfigDict(from_attributes=True)


# =====================================================
# MODULE 21 - COUNSELLING REQUEST SCHEMAS
# =====================================================

class CounsellingRequestCreate(BaseModel):
    student_id: int
    student_name: str = Field(min_length=1, max_length=150)
    student_email: EmailStr
    country: Optional[str] = Field(default=None, max_length=100)
    opportunity_id: Optional[int] = None
    counselling_topic: str = Field(
        default="Overseas Education Counselling",
        max_length=200
    )
    preferred_date: Optional[date] = None
    message: Optional[str] = None


class CounsellingRequestUpdate(BaseModel):
    status: Literal["Pending", "Scheduled", "Completed", "Cancelled", "Rejected"]
    counsellor_notes: Optional[str] = None


class CounsellingRequestResponse(BaseModel):
    id: int
    student_id: int
    student_name: str
    student_email: str
    country: Optional[str] = None
    opportunity_id: Optional[int] = None
    counselling_topic: str
    preferred_date: Optional[date] = None
    message: Optional[str] = None
    status: str
    counsellor_notes: Optional[str] = None
    created_at: Optional[datetime] = None
    model_config = ConfigDict(from_attributes=True)


# =====================================================
# MODULE 21 - GLOBAL SCHOLARSHIP SCHEMAS
# =====================================================

class GlobalScholarshipCreate(BaseModel):
    opportunity_id: int
    scholarship_name: str = Field(min_length=1, max_length=200)
    provider_name: Optional[str] = None
    description: Optional[str] = None
    eligibility: Optional[str] = None
    amount: Optional[float] = Field(default=None, ge=0)
    currency: str = Field(default="USD", min_length=1, max_length=20)
    application_deadline: Optional[date] = None
    official_website: Optional[str] = None


class GlobalScholarshipResponse(BaseModel):
    id: int
    opportunity_id: int
    scholarship_name: str
    provider_name: Optional[str] = None
    description: Optional[str] = None
    eligibility: Optional[str] = None
    amount: Optional[float] = None
    currency: str
    application_deadline: Optional[date] = None
    official_website: Optional[str] = None
    created_at: Optional[datetime] = None
    model_config = ConfigDict(from_attributes=True)
