from sqlalchemy import ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class CollegeProfileDetails(Base):
    __tablename__ = "college_profile_details"

    college_id: Mapped[int] = mapped_column(
        ForeignKey("colleges.id", ondelete="CASCADE"), primary_key=True
    )
    institution_email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    placement_contact: Mapped[str | None] = mapped_column(String(150), nullable=True)
    logo_storage_key: Mapped[str | None] = mapped_column(String(80), nullable=True)
    logo_file_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    logo_content_type: Mapped[str | None] = mapped_column(String(100), nullable=True)
    logo_size_bytes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    verification_storage_key: Mapped[str | None] = mapped_column(String(80), nullable=True)
    verification_file_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    verification_content_type: Mapped[str | None] = mapped_column(String(100), nullable=True)
    verification_size_bytes: Mapped[int | None] = mapped_column(Integer, nullable=True)
