
import enum

from datetime import datetime, timezone

from sqlalchemy import (
    DateTime,
    Enum,
    Integer,
    String
)

from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class CompanyStatus(str, enum.Enum):
    PENDING_APPROVAL = "PENDING_APPROVAL"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"
    DISABLED = "DISABLED"
    CORRECTIONS_REQUIRED = "CORRECTIONS_REQUIRED"

class Company(Base):

    __tablename__ = "companies"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    company_name: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
        index=True
    )

    website: Mapped[str] = mapped_column(
        String(255),
        nullable=False
    )

    industry: Mapped[str] = mapped_column(
        String(150),
        nullable=False
    )

    company_size: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True
    )

    headquarters: Mapped[str] = mapped_column(
        String(255),
        nullable=False
    )

    country: Mapped[str] = mapped_column(
        String(100),
        nullable=False
    )

    verification_document: Mapped[str | None] = mapped_column(
        String(500),
        nullable=True
    )

    status: Mapped[CompanyStatus] = mapped_column(
        Enum(CompanyStatus, name="company_status"),
        default=CompanyStatus.PENDING_APPROVAL,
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
