
import enum

from datetime import datetime, timezone

from sqlalchemy import (
    DateTime,
    Enum,
    Integer,
    String,
    JSON
)

from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class CollegeStatus(str, enum.Enum):
    PENDING_APPROVAL = "PENDING_APPROVAL"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"
    DISABLED = "DISABLED"
    CORRECTIONS_REQUIRED = "CORRECTIONS_REQUIRED"


class College(Base):

    __tablename__ = "colleges"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    college_name: Mapped[str] = mapped_column(
        String(255),
        nullable=False
    )

    college_code: Mapped[str | None] = mapped_column(
        String(50),
        unique=True,
        index=True,
        nullable=True
    )

    college_type: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True
    )

    website: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True
    )

    university_name: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True
    )

    address: Mapped[str | None] = mapped_column(
        String(500),
        nullable=True
    )

    city: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True
    )

    state: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True
    )

    departments: Mapped[list | None] = mapped_column(
        JSON,
        nullable=True
    )

    graduation_years: Mapped[list | None] = mapped_column(
        JSON,
        nullable=True
    )

    placement_office_email: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True
    )

    placement_office_phone: Mapped[str | None] = mapped_column(
        String(20),
        nullable=True
    )

    verification_document: Mapped[str | None] = mapped_column(
        String(500),
        nullable=True
    )

    status: Mapped[CollegeStatus] = mapped_column(
        Enum(CollegeStatus, name="college_status"),
        default=CollegeStatus.PENDING_APPROVAL,
        nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    students: Mapped[list["Student"]] = relationship(
        "Student",
        back_populates="college",
    )
