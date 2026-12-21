
import enum

from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    DateTime,
    Enum,
    Integer,
    String
)

from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class UserRole(str, enum.Enum):
    PLATFORM_ADMIN = "PLATFORM_ADMIN"
    ADMIN = "ADMIN"
    TPO = "TPO"
    HR = "HR"
    STUDENT = "STUDENT"
    PROVIDER = "PROVIDER"


class AccountStatus(str, enum.Enum):
    PENDING_EMAIL = "PENDING_EMAIL"
    PENDING_VERIFICATION = "PENDING_VERIFICATION"
    ACTIVE = "ACTIVE"
    REJECTED = "REJECTED"
    DISABLED = "DISABLED"
    SUSPENDED = "SUSPENDED"


class User(Base):

    __tablename__ = "users"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    full_name: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
        default="Test User",
    )

    email: Mapped[str] = mapped_column(
        String(255),
        unique=True,
        index=True,
        nullable=False
    )

    phone: Mapped[str | None] = mapped_column(
        String(20),
        nullable=True
    )

    password_hash: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
        default="!",
    )

    role: Mapped[UserRole] = mapped_column(
        Enum(UserRole, name="user_role"),
        nullable=False
    )

    account_status: Mapped[AccountStatus] = mapped_column(
        Enum(AccountStatus, name="account_status"),
        default=AccountStatus.PENDING_VERIFICATION,
        nullable=False
    )

    email_verified: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False
    )

    is_active: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        nullable=False
    )

    provider_approved: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False
    )

    token_version: Mapped[int] = mapped_column(
        Integer,
        default=0,
        server_default="0",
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

    hr_profile: Mapped["HRProfile | None"] = relationship(uselist=False)

    @property
    def company_id(self) -> int | None:
        return self.hr_profile.company_id if self.hr_profile else None

    provider = relationship("Provider", uselist=False)

    @property
    def provider_id(self) -> int | None:
        return self.provider.id if self.provider else None

    tpo_profile = relationship("TPOProfile", uselist=False)
    student_profile = relationship("StudentProfile", uselist=False)

    @property
    def college_id(self) -> int | None:
        profile = self.tpo_profile if self.role == UserRole.TPO else self.student_profile
        return profile.college_id if profile else None
