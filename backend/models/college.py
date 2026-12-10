
from sqlalchemy import Boolean, Column, Integer, String, Text, text
from backend.database import Base


class College(Base):
    """Institution details linked to TPO accounts and student profiles."""

    __tablename__ = "colleges"

    id = Column(Integer, primary_key=True, index=True)

    college_name = Column(String(200), nullable=False)
    college_code = Column(String(50), nullable=True)
    institution_email = Column(String(150), nullable=True)
    website = Column(String(255), nullable=True)
    college_type = Column(String(100), nullable=True)
    university = Column(String(200), nullable=True)

    address = Column(Text, nullable=True)
    city = Column(String(100), nullable=True)
    state = Column(String(100), nullable=True)

    departments = Column(Text, nullable=True)
    graduation_years = Column(String(100), nullable=True)

    placement_contact = Column(String(150), nullable=True)
    placement_email = Column(String(150), nullable=True)
    placement_phone = Column(String(20), nullable=True)
    logo_storage_key = Column(String(80), nullable=True)
    logo_file_name = Column(String(255), nullable=True)
    logo_content_type = Column(String(100), nullable=True)
    logo_size_bytes = Column(Integer, nullable=True)
    verification_document_storage_key = Column(String(80), nullable=True)
    verification_document_file_name = Column(String(255), nullable=True)
    verification_document_content_type = Column(String(100), nullable=True)
    verification_document_size_bytes = Column(Integer, nullable=True)
    organization_verification_status = Column(
        String(20), nullable=False, default="Pending", server_default="Pending"
    )
    identity_review_required = Column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
