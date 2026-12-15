
from datetime import datetime, timezone

from sqlalchemy import (
    DateTime,
    ForeignKey,
    Integer,
    String,
    UniqueConstraint
)

from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class StudentProfile(Base):

    __tablename__ = "student_profiles"

    __table_args__ = (
        UniqueConstraint(
            "college_id",
            "roll_number",
            name="uq_student_college_roll"
        ),
    )

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False
    )

    college_id: Mapped[int] = mapped_column(
        ForeignKey("colleges.id", ondelete="RESTRICT"),
        index=True,
        nullable=False
    )

    roll_number: Mapped[str | None] = mapped_column(
        String(50),
        nullable=True
    )

    degree: Mapped[str | None] = mapped_column(
        String(150),
        nullable=True
    )

    branch: Mapped[str] = mapped_column(
        String(150),
        nullable=False
    )

    graduation_year: Mapped[int] = mapped_column(
        Integer,
        nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )
