from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
    func,
    text,
)

from backend.database import Base


class Company(Base):
    __tablename__ = "companies"

    id = Column(Integer, primary_key=True, index=True)
    company_name = Column(String(255), nullable=False, index=True)
    website = Column(String(255), nullable=False)
    industry = Column(String(150), nullable=False)
    recruitment_email = Column(String(255), nullable=False)
    company_size = Column(String(100), nullable=True)
    headquarters = Column(String(255), nullable=False)
    country = Column(String(100), nullable=False)
    verification_document_storage_key = Column(String(80), nullable=True)
    verification_document_file_name = Column(String(255), nullable=True)
    verification_document_content_type = Column(String(100), nullable=True)
    verification_document_size_bytes = Column(Integer, nullable=True)
    status = Column(
        String(30), nullable=False, default="Pending", server_default="Pending"
    )
    created_at = Column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )


class EmailVerificationToken(Base):
    __tablename__ = "email_verification_tokens"
    __table_args__ = (
        UniqueConstraint("token_hash", name="uq_email_verification_tokens_token_hash"),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    token_hash = Column(String(64), nullable=False, index=True)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    used_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


class PasswordResetToken(Base):
    __tablename__ = "password_reset_tokens"
    __table_args__ = (
        UniqueConstraint("token_hash", name="uq_password_reset_tokens_token_hash"),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    token_hash = Column(String(64), nullable=False, index=True)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    used_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


class RefreshToken(Base):
    __tablename__ = "refresh_tokens"
    __table_args__ = (
        UniqueConstraint("token_hash", name="uq_refresh_tokens_token_hash"),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    token_hash = Column(String(64), nullable=False, index=True)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    revoked_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


class OrganizationVerificationHistory(Base):
    __tablename__ = "organization_verification_history"
    __table_args__ = (
        CheckConstraint(
            "(college_id IS NOT NULL AND company_id IS NULL) OR "
            "(college_id IS NULL AND company_id IS NOT NULL)",
            name="ck_verification_history_one_organization",
        ),
    )

    id = Column(Integer, primary_key=True, index=True)
    college_id = Column(
        Integer, ForeignKey("colleges.id", ondelete="RESTRICT"), nullable=True, index=True
    )
    company_id = Column(
        Integer, ForeignKey("companies.id", ondelete="RESTRICT"), nullable=True, index=True
    )
    admin_user_id = Column(
        Integer, ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    action = Column(String(50), nullable=False)
    previous_status = Column(String(50), nullable=True)
    new_status = Column(String(50), nullable=False)
    notes = Column(Text, nullable=True)
    created_at = Column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


class PlatformSetting(Base):
    __tablename__ = "platform_settings"

    id = Column(Integer, primary_key=True)
    platform_name = Column(
        String(150),
        nullable=False,
        default="Training and Placement Platform",
        server_default="Training and Placement Platform",
    )
    support_email = Column(String(255), nullable=True)
    support_phone = Column(String(20), nullable=True)
    website_url = Column(String(255), nullable=True)
    student_registration_enabled = Column(
        Boolean, nullable=False, default=True, server_default=text("true")
    )
    tpo_registration_enabled = Column(
        Boolean, nullable=False, default=True, server_default=text("true")
    )
    hr_registration_enabled = Column(
        Boolean, nullable=False, default=True, server_default=text("true")
    )
    require_email_verification = Column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    require_student_approval = Column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    require_tpo_hr_approval = Column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    minimum_password_length = Column(
        Integer, nullable=False, default=8, server_default="8"
    )
    access_token_expiry_minutes = Column(
        Integer, nullable=False, default=30, server_default="30"
    )
    refresh_token_expiry_days = Column(
        Integer, nullable=False, default=7, server_default="7"
    )
    email_notifications_enabled = Column(
        Boolean, nullable=False, default=True, server_default=text("true")
    )
    in_app_notifications_enabled = Column(
        Boolean, nullable=False, default=True, server_default=text("true")
    )
    maintenance_mode = Column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    maintenance_message = Column(Text, nullable=True)
    updated_at = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )
