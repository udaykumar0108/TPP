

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
    UniqueConstraint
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
