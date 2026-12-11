
from datetime import datetime
from decimal import Decimal
from enum import Enum as PyEnum

from sqlalchemy import (
    DateTime,
    Enum,
    Integer,
    JSON,
    Numeric,
    String,
    Text,
    func,
)
from sqlalchemy.ext.hybrid import hybrid_property
from sqlalchemy.orm import Mapped, mapped_column, relationship, foreign, synonym
from app.models.company import Company

from app.database import Base


# Job posting statuses
class JobStatus(str, PyEnum):
    DRAFT = "DRAFT"
    OPEN = "OPEN"
    CLOSED = "CLOSED"
    EXPIRED = "EXPIRED"
    ARCHIVED = "ARCHIVED"


# Job posting model
class Job(Base):
    __tablename__ = "jobs"

    # Primary key
    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )

    
    # Company and recruiter details
    company_id: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    company_name: Mapped[str | None] = mapped_column(
        String(200),
        nullable=True,
    )

    recruiter_id: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )


    # Basic job details
    title: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
    )

    description: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    category: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
    )

    employment_type: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
    )

    work_mode: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
    )

    location: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
    )

    # Required skills
    required_skills: Mapped[list[str]] = mapped_column(
        JSON,
        default=list,
        nullable=False,
    )

    # Eligibility criteria
    degree: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
    )

    branches: Mapped[list[str] | None] = mapped_column(
        JSON,
        nullable=True,
    )

    graduation_years: Mapped[list[str] | None] = mapped_column(
        JSON,
        nullable=True,
    )

    cgpa: Mapped[Decimal | None] = mapped_column(
        Numeric(4, 2),
        nullable=True,
    )

    backlogs: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
    )

    experience: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
    )

    target_colleges: Mapped[list[str] | None] = mapped_column(
        JSON,
        nullable=True,
    )

    visibility: Mapped[str] = mapped_column(
        String(20),
        default="Public",
        server_default="Public",
        nullable=False,
    )

    # Salary details
    salary_min: Mapped[Decimal | None] = mapped_column(
        Numeric(12, 2),
        nullable=True,
    )

    salary_max: Mapped[Decimal | None] = mapped_column(
        Numeric(12, 2),
        nullable=True,
    )

    currency: Mapped[str | None] = mapped_column(
        String(10),
        nullable=True,
    )

    # Application deadline
    application_deadline: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
    )

    # Job status
    status: Mapped[JobStatus] = mapped_column(
        Enum(JobStatus, name="job_status"),
        default=JobStatus.DRAFT,
        nullable=False,
    )

    # Record creation and update timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    # Member4 compatibility aliases; Main Job columns remain canonical.
    job_title = synonym("title")

    @hybrid_property
    def is_active(self) -> bool:
        return self.status == JobStatus.OPEN

    @is_active.setter
    def is_active(self, value: bool) -> None:
        self.status = JobStatus.OPEN if value else JobStatus.CLOSED

    @is_active.expression
    def is_active(cls):
        return cls.status == JobStatus.OPEN

    company = relationship(
        "Company",
        primaryjoin=lambda: foreign(Job.company_id) == Company.id,
        viewonly=True,
        uselist=False,
    )

    applications = relationship(
        "Application",
        back_populates="job",
    )
