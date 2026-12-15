from sqlalchemy import Boolean, Column, ForeignKey, Integer, String, text
from sqlalchemy.orm import relationship

from backend.database import Base


class User(Base):
    """Login account; API response schemas intentionally omit `password_hash`."""

    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(150), nullable=False)
    email = Column(String(255), nullable=False, unique=True, index=True)
    phone = Column(String(30), nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), nullable=False)
    designation = Column(String(150), nullable=True)
    college_id = Column(Integer, ForeignKey("colleges.id"), nullable=True)
    company_id = Column(
        Integer, ForeignKey("companies.id", ondelete="SET NULL"), nullable=True, index=True
    )
    provider_id = Column(
        Integer, ForeignKey("providers.id", ondelete="SET NULL"), nullable=True, index=True
    )
    account_status = Column(
        String(30), nullable=False, default="Active", server_default="Active", index=True
    )
    is_active = Column(
        Boolean, nullable=False, default=True, server_default=text("true")
    )
    token_version = Column(Integer, nullable=False, default=0, server_default="0")
    email_verification_status = Column(
        String(20), nullable=False, default="Pending", server_default="Pending"
    )

    college = relationship("College")
    company = relationship("Company")
    provider = relationship("Provider")

    @property
    def organization_verification_status(self) -> str | None:
        return (
            self.college.organization_verification_status
            if self.college is not None
            else None
        )
