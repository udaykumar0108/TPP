

from sqlalchemy import (
    Column,
    Integer,
    String,
    Boolean,
    Date,
    DateTime,
    Time,
    Text,
    Float,
    UniqueConstraint,
    ForeignKey
)
from sqlalchemy.sql import func
from database import Base


# -----------------------------
# MODULE 23 - STUDENT PROFILE
# -----------------------------

class StudentProfile(Base):
    __tablename__ = "student_profiles"

    id = Column(Integer, primary_key=True, index=True)

    student_id = Column(Integer, unique=True, nullable=False, index=True)

    course = Column(String(100), nullable=False)
    branch = Column(String(100), nullable=False)
    year_of_study = Column(Integer, nullable=False)
    cgpa = Column(Float, nullable=False)


# -----------------------------
# MODULE 23 - OPPORTUNITY
# -----------------------------

class Opportunity(Base):
    __tablename__ = "opportunities"

    id = Column(Integer, primary_key=True, index=True)

    title = Column(String(150), nullable=False)
    company = Column(String(150), nullable=False)
    location = Column(String(150), nullable=True)
    type = Column(String(50), nullable=False)
    description = Column(Text, nullable=True)

    deadline = Column(Date, nullable=False)

    provider_id = Column(Integer, nullable=False, index=True)

    eligibility_criteria = Column(Text, nullable=True)
    eligible_courses = Column(Text, nullable=True)
    eligible_branches = Column(Text, nullable=True)
    minimum_year = Column(Integer, nullable=True)
    minimum_cgpa = Column(Float, nullable=True)

    registration_open = Column(Boolean, default=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )


# -----------------------------
# MODULE 23 - PARTICIPATION
# -----------------------------

class Participation(Base):
    __tablename__ = "participations"

    __table_args__ = (
        UniqueConstraint(
            "student_id",
            "opportunity_type",
            "opportunity_id",
            name="unique_student_opportunity"
        ),
    )

    id = Column(Integer, primary_key=True, index=True)

    student_id = Column(Integer, nullable=False, index=True)
    provider_id = Column(Integer, nullable=False, index=True)

    opportunity_type = Column(String(50), nullable=False)
    opportunity_id = Column(Integer, nullable=False)

    status = Column(String(30), default="Pending", nullable=False)

    attendance_status = Column(
        String(30),
        default="Not Marked"
    )

    progress = Column(Integer, default=0)
    is_completed = Column(Boolean, default=False)

    certificate_reference = Column(Text, nullable=True)

    registered_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    reviewed_at = Column(DateTime(timezone=True), nullable=True)

    notes = Column(Text, nullable=True)


# -----------------------------
# MODULE 8 - HR INTERVIEW
# -----------------------------

class Interview(Base):
    __tablename__ = "interviews"

    id = Column(Integer, primary_key=True, index=True)

    candidate = Column(String(150), nullable=False)
    job_role = Column(String(150), nullable=False)
    interview_round = Column(String(100), nullable=False)

    date = Column(Date, nullable=False)
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)

    mode = Column(String(30), nullable=False)

    interviewer = Column(String(150), nullable=True)
    interviewer_email = Column(String(150), nullable=True)

    meeting_info = Column(Text, nullable=True)
    cohort = Column(String(50), nullable=True)

    status = Column(
        String(30),
        default="Scheduled",
        nullable=False
    )

    notes = Column(Text, nullable=True)

# LEGACY MODULES 16, 18, 19, AND 21 MODELS
class TrainingProgram(Base):
    __tablename__ = "training_programs"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(150), nullable=False)
    provider = Column(String(150), nullable=False)
    description = Column(Text, nullable=True)
    domain = Column(String(100), nullable=False)
    technologies = Column(Text, nullable=True)
    mode = Column(String(50), nullable=False)
    duration = Column(String(100), nullable=False)
    schedule = Column(Text, nullable=True)
    fee = Column(Float, nullable=True)
    eligibility = Column(Text, nullable=True)
    enrollment_deadline = Column(Date, nullable=False)
    provider_id = Column(Integer, nullable=False, index=True)
    is_published = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class TrainingEnrollment(Base):
    __tablename__ = "training_enrollments"

    __table_args__ = (
        UniqueConstraint(
            "student_id",
            "training_program_id",
            name="unique_student_training_enrollment"
        ),
    )

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, nullable=False, index=True)
    provider_id = Column(Integer, nullable=False, index=True)
    training_program_id = Column(Integer, nullable=False, index=True)
    status = Column(String(30), default="Enrolled", nullable=False)
    progress = Column(Integer, default=0, nullable=False)
    is_completed = Column(Boolean, default=False, nullable=False)
    enrolled_at = Column(DateTime(timezone=True), server_default=func.now())
    completed_at = Column(DateTime(timezone=True), nullable=True)
    notes = Column(Text, nullable=True)

class TrainingAttendance(Base):
    __tablename__ = "training_attendance"

    __table_args__ = (
        UniqueConstraint(
            "enrollment_id",
            "attendance_date",
            "session_name",
            name="unique_training_session_attendance"
        ),
    )

    id = Column(Integer, primary_key=True, index=True)
    enrollment_id = Column(Integer, nullable=False, index=True)
    student_id = Column(Integer, nullable=False, index=True)
    provider_id = Column(Integer, nullable=False, index=True)
    attendance_date = Column(Date, nullable=False)
    session_name = Column(String(150), default="General", nullable=False)
    attendance_status = Column(String(30), nullable=False)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class TrainingCertificate(Base):
    __tablename__ = "training_certificates"

    id = Column(Integer, primary_key=True, index=True)
    enrollment_id = Column(Integer, unique=True, nullable=False, index=True)
    student_id = Column(Integer, nullable=False, index=True)
    provider_id = Column(Integer, nullable=False, index=True)
    training_program_id = Column(Integer, nullable=False, index=True)
    certificate_reference = Column(String(200), unique=True, nullable=False)
    certificate_url = Column(Text, nullable=True)
    issued_at = Column(DateTime(timezone=True), server_default=func.now())

class Mentor(Base):
    __tablename__ = "mentors"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    designation = Column(String(150), nullable=True)
    expertise = Column(String(200), nullable=False)
    experience = Column(String(100), nullable=False)
    email = Column(String(255), nullable=False, unique=True, index=True)
    bio = Column(Text, nullable=True)
    services = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class MentorAvailability(Base):
    __tablename__ = "mentor_availability"

    __table_args__ = (
        UniqueConstraint(
            "mentor_id",
            "slot_time",
            name="uq_mentor_availability_slot"
        ),
    )

    id = Column(Integer, primary_key=True, index=True)
    mentor_id = Column(
        Integer,
        ForeignKey("mentors.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    slot_time = Column(String(30), nullable=False)
    is_available = Column(Boolean, default=True, nullable=False)

class MentorshipRequest(Base):
    __tablename__ = "mentorship_requests"

    id = Column(Integer, primary_key=True, index=True)
    mentor_id = Column(
        Integer,
        ForeignKey("mentors.id"),
        nullable=False,
        index=True
    )
    student_name = Column(String(150), nullable=False)
    session_date = Column(Date, nullable=False)
    session_time = Column(String(30), nullable=False)
    topic = Column(Text, nullable=False)
    status = Column(String(30), default="Confirmed", nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class MentorshipFeedback(Base):
    __tablename__ = "mentorship_feedback"

    id = Column(Integer, primary_key=True, index=True)
    request_id = Column(
        Integer,
        ForeignKey("mentorship_requests.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True
    )
    rating = Column(Integer, nullable=False)
    feedback = Column(Text, nullable=False)
    recommendations = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class AcademicProject(Base):
    __tablename__ = "academic_projects"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    domain = Column(String(150), nullable=False)
    technologies = Column(Text, nullable=True)
    required_skills = Column(Text, nullable=True)
    team_size = Column(Integer, nullable=False)
    duration = Column(String(100), nullable=False)
    eligibility = Column(Text, nullable=True)
    mentor = Column(String(150), nullable=True)
    deliverables = Column(Text, nullable=True)
    owner_id = Column(Integer, nullable=False, index=True)
    is_published = Column(Boolean, default=False, nullable=False)
    progress = Column(Integer, default=0, nullable=False)
    status = Column(String(30), default="Open", nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now(), nullable=True)

class AcademicProjectApplication(Base):
    __tablename__ = "academic_project_applications"

    __table_args__ = (
        UniqueConstraint(
            "project_id",
            "student_id",
            name="unique_student_project_application"
        ),
    )

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(
        Integer,
        ForeignKey("academic_projects.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    student_id = Column(Integer, nullable=False, index=True)
    student_name = Column(String(150), nullable=False)
    student_email = Column(String(255), nullable=True)
    status = Column(String(30), default="Applied", nullable=False)
    applied_at = Column(DateTime(timezone=True), server_default=func.now())
    reviewed_at = Column(DateTime(timezone=True), nullable=True)
    notes = Column(Text, nullable=True)

class AcademicProjectSubmission(Base):
    __tablename__ = "academic_project_submissions"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(
        Integer,
        ForeignKey("academic_projects.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    student_id = Column(Integer, nullable=False, index=True)
    deliverable_title = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    submission_url = Column(Text, nullable=True)
    status = Column(String(30), default="Pending", nullable=False)
    feedback = Column(Text, nullable=True)
    submitted_at = Column(DateTime(timezone=True), server_default=func.now())
    reviewed_at = Column(DateTime(timezone=True), nullable=True)

class AcademicProjectFeedback(Base):
    __tablename__ = "academic_project_feedback"

    __table_args__ = (
        UniqueConstraint(
            "project_id",
            "student_id",
            name="unique_student_project_feedback"
        ),
    )

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(
        Integer,
        ForeignKey("academic_projects.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    student_id = Column(Integer, nullable=False, index=True)
    rating = Column(Integer, nullable=False)
    feedback = Column(Text, nullable=False)
    recommendations = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class GlobalOpportunity(Base):
    __tablename__ = "global_opportunities"

    id = Column(Integer, primary_key=True, index=True)

    title = Column(String(200), nullable=False)
    university = Column(String(200), nullable=False)
    country = Column(String(100), nullable=False)
    course = Column(String(200), nullable=True)
    level = Column(String(100), nullable=False)

    duration = Column(String(100), nullable=True)
    cost_display = Column(String(150), nullable=True)

    scholarship_details = Column(Text, nullable=True)
    eligibility = Column(Text, nullable=True)
    language_requirements = Column(Text, nullable=True)

    application_deadline = Column(Date, nullable=True)

    opportunity_type = Column(
        String(50),
        nullable=False,
        default="Admission"
    )

    description = Column(Text, nullable=True)
    official_application_url = Column(Text, nullable=False)

    location = Column(String(200), nullable=True)

    tuition_fee = Column(Float, nullable=True)
    estimated_cost = Column(Float, nullable=True)
    currency = Column(String(20), default="USD", nullable=False)

    provider_id = Column(Integer, nullable=False, index=True)
    is_published = Column(Boolean, default=False, nullable=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now(), nullable=True)

class StudentEnquiry(Base):
    __tablename__ = "student_enquiries"

    id = Column(Integer, primary_key=True, index=True)

    opportunity_id = Column(
        Integer,
        ForeignKey("global_opportunities.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    student_id = Column(Integer, nullable=False, index=True)
    student_name = Column(String(150), nullable=False)
    student_email = Column(String(255), nullable=False)
    phone = Column(String(30), nullable=True)

    message = Column(Text, nullable=False)

    status = Column(String(30), default="Pending", nullable=False)
    provider_response = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

class CounsellingRequest(Base):
    __tablename__ = "counselling_requests"

    id = Column(Integer, primary_key=True, index=True)

    student_id = Column(Integer, nullable=False, index=True)
    student_name = Column(String(150), nullable=False)
    student_email = Column(String(255), nullable=False)

    country = Column(String(100), nullable=True)

    opportunity_id = Column(
        Integer,
        ForeignKey("global_opportunities.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )

    counselling_topic = Column(String(200), nullable=False)
    preferred_date = Column(Date, nullable=True)
    message = Column(Text, nullable=True)

    status = Column(String(30), default="Pending", nullable=False)
    counsellor_notes = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

class GlobalScholarship(Base):
    __tablename__ = "global_scholarships"

    id = Column(Integer, primary_key=True, index=True)

    opportunity_id = Column(
        Integer,
        ForeignKey("global_opportunities.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    scholarship_name = Column(String(200), nullable=False)
    provider_name = Column(String(200), nullable=True)
    description = Column(Text, nullable=True)
    eligibility = Column(Text, nullable=True)
    amount = Column(Float, nullable=True)
    currency = Column(String(20), default="USD", nullable=False)
    application_deadline = Column(Date, nullable=True)
    official_website = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
