
from sqlalchemy import (
    Boolean,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Table,
    Text,
    func,
)
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import JSONB

from backend.database import Base


job_target_colleges = Table(
    "job_target_colleges",
    Base.metadata,
    Column(
        "job_id",
        ForeignKey("jobs.id", ondelete="CASCADE"),
        primary_key=True,
    ),
    Column(
        "college_id",
        ForeignKey("colleges.id", ondelete="CASCADE"),
        primary_key=True,
    ),
)


class Job(Base):
    """Job opening fields shared by the careers and student opportunity pages."""

    __tablename__ = "jobs"
    __table_args__ = (
        Index("ix_jobs_status_deadline", "status", "deadline"),
    )

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(150), nullable=False)
    company = Column(String(150), nullable=False)
    location = Column(String(150), nullable=True)
    job_type = Column(String(50), nullable=True)
    salary = Column(String(100), nullable=True)
    eligibility = Column(Text, nullable=True)
    description = Column(Text, nullable=False)
    deadline = Column(Date, nullable=True)
    status = Column(String(30), nullable=False, default="Draft", server_default="Draft")
    college_id = Column(Integer, ForeignKey("colleges.id"), nullable=True, index=True)
    category = Column(String(100), nullable=True, index=True)
    work_mode = Column(String(20), nullable=True, index=True)
    salary_currency = Column(String(3), nullable=True)
    required_skills = Column(JSONB, nullable=False, default=list, server_default="[]")
    required_branches = Column(JSONB, nullable=False, default=list, server_default="[]")
    graduation_years = Column(JSONB, nullable=False, default=list, server_default="[]")
    min_cgpa = Column(Numeric(4, 2), nullable=True)
    max_backlogs = Column(Integer, nullable=True)
    min_experience_years = Column(Numeric(5, 2), nullable=True)
    max_experience_years = Column(Numeric(5, 2), nullable=True)
    experience_level = Column(
        String(20), nullable=False, default="Any", server_default="Any"
    )
    recruitment_type = Column(
        String(20), nullable=False, default="Both", server_default="Both"
    )
    is_walk_in = Column(Boolean, nullable=False, default=False, server_default="false")
    application_url = Column(String(2048), nullable=True)
    degree = Column(String(150), nullable=True)
    recruitment_stages = Column(JSONB, nullable=False, default=list, server_default="[]")
    contact_information = Column(String(255), nullable=True)
    recruiter_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    created_at = Column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    target_colleges = relationship(
        "College", secondary=job_target_colleges, lazy="selectin"
    )
