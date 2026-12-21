from sqlalchemy import (
    CheckConstraint,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    func,
)
from sqlalchemy import JSON
from sqlalchemy.orm import relationship

from app.database import Base


class Provider(Base):
    """Opportunity Provider & Training Partner organization."""

    __tablename__ = "providers"
    __table_args__ = (
        CheckConstraint(
            "status IN ('PENDING', 'APPROVED', 'REJECTED', 'NEEDS_CORRECTION', 'SUSPENDED', 'DISABLED')",
            name="ck_providers_valid_status",
        ),
    )

    id = Column(Integer, primary_key=True, index=True)
    owner_user_id = Column(Integer, ForeignKey("users.id"), nullable=False, unique=True)
    organization_name = Column(String(255), nullable=False, index=True)
    email = Column(String(255), nullable=False, unique=True, index=True)
    phone = Column(String(30), nullable=False)
    website = Column(String(255), nullable=True)
    provider_type = Column(String(100), nullable=False)
    categories = Column(JSON, nullable=False, default=list, server_default="[]")
    address = Column(Text, nullable=False)
    city = Column(String(100), nullable=True)
    state = Column(String(100), nullable=True)
    country = Column(String(100), nullable=True)
    description = Column(Text, nullable=True)
    verification_document_storage_key = Column(String(80), nullable=True)
    verification_document_file_name = Column(String(255), nullable=True)
    verification_document_content_type = Column(String(100), nullable=True)
    verification_document_size_bytes = Column(Integer, nullable=True)
    status = Column(
        String(30), nullable=False, default="PENDING", server_default="PENDING", index=True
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


class ProviderVerificationHistory(Base):
    """Audit trail of admin decisions and status changes on a provider."""

    __tablename__ = "provider_verification_history"

    id = Column(Integer, primary_key=True, index=True)
    provider_id = Column(
        Integer, ForeignKey("providers.id", ondelete="CASCADE"), nullable=False, index=True
    )
    admin_user_id = Column(
        Integer, ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    action = Column(String(50), nullable=False)
    previous_status = Column(String(30), nullable=True)
    new_status = Column(String(30), nullable=False)
    notes = Column(Text, nullable=True)
    created_at = Column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    provider = relationship("Provider")
    admin = relationship("User", foreign_keys=[admin_user_id])


class ProviderOpportunity(Base):
    """Training / workshop / certification / event opportunity owned by an approved provider."""

    __tablename__ = "provider_opportunities"
    __table_args__ = (
        CheckConstraint(
            "status IN ('Draft', 'Published', 'Closed')",
            name="ck_provider_opportunities_valid_status",
        ),
        CheckConstraint(
            "mode IN ('Online', 'Offline', 'Hybrid')",
            name="ck_provider_opportunities_valid_mode",
        ),
    )

    id = Column(Integer, ForeignKey("opportunities.id", ondelete="CASCADE"), primary_key=True)
    listing = relationship("Opportunity")
    provider_id = Column(
        Integer, ForeignKey("providers.id", ondelete="CASCADE"), nullable=False, index=True
    )
    created_by_user_id = Column(
        Integer, ForeignKey("users.id", ondelete="RESTRICT"), nullable=False
    )
    title = Column(String(150), nullable=False)
    category = Column(String(100), nullable=False, index=True)
    location = Column(String(150), nullable=True)
    mode = Column(String(30), nullable=False, default="Online", server_default="Online")
    description = Column(Text, nullable=False)
    eligibility = Column(Text, nullable=True)
    deadline = Column(Date, nullable=True)
    status = Column(
        String(30), nullable=False, default="Draft", server_default="Draft", index=True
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

    provider = relationship("Provider")
    created_by = relationship("User", foreign_keys=[created_by_user_id])
