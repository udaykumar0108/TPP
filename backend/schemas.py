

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
