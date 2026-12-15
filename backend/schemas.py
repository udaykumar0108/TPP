

from pydantic import BaseModel, ConfigDict, Field, EmailStr
from typing import Optional, Literal
from datetime import date, datetime, time


# =====================================================
# MODULE 23 - OPPORTUNITY SCHEMAS
# =====================================================





# =====================================================
# MODULE 23 - PARTICIPATION SCHEMAS
# =====================================================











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
