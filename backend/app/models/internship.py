from datetime import datetime

from sqlalchemy import (
    Column, Integer, String, Text, Date, DateTime, Numeric,
    ForeignKey, JSON, UniqueConstraint
)

from app.database import Base


class Internship(Base):
    __tablename__ = "internships"

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=False, index=True)

    title = Column(String(200), nullable=False)
    organization = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    domain = Column(String(150), nullable=False)
    required_skills = Column(JSON, nullable=False, default=list)

    duration = Column(String(100), nullable=False)
    start_date = Column(Date, nullable=True)
    end_date = Column(Date, nullable=True)

    work_mode = Column(String(50), nullable=False)
    location = Column(String(200), nullable=False)
    stipend = Column(Numeric(12, 2), nullable=True)
    eligibility = Column(Text, nullable=False)

    application_deadline = Column(Date, nullable=False)
    application_method = Column(String(20), nullable=False, default="INTERNAL")
    external_application_url = Column(String(1000), nullable=True)

    status = Column(String(20), nullable=False, default="DRAFT", index=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(
        DateTime, nullable=False,
        default=datetime.utcnow, onupdate=datetime.utcnow
    )


class InternshipApplication(Base):
    __tablename__ = "internship_applications"
    __table_args__ = (
        UniqueConstraint(
            "internship_id",
            "student_id",
            name="uq_internship_student_application"
        ),
    )

    id = Column(Integer, primary_key=True, index=True)
    internship_id = Column(
        Integer, ForeignKey("internships.id"), nullable=False, index=True
    )
    student_id = Column(
        Integer, ForeignKey("students.id"), nullable=False, index=True
    )
    status = Column(String(30), nullable=False, default="APPLIED")
    applied_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(
        DateTime, nullable=False,
        default=datetime.utcnow, onupdate=datetime.utcnow
    )
