from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text, func

from backend.database import Base


class Interview(Base):
    __tablename__ = "interviews"

    id = Column(Integer, primary_key=True, index=True)
    application_id = Column(
        Integer,
        ForeignKey("job_applications.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    round_name = Column(String(150), nullable=False)
    starts_at = Column(DateTime(timezone=True), nullable=False, index=True)
    ends_at = Column(DateTime(timezone=True), nullable=True)
    mode = Column(String(30), nullable=False)
    meeting_details = Column(Text, nullable=True)
    interviewer = Column(String(200), nullable=True)
    notes = Column(Text, nullable=True)
    status = Column(
        String(30),
        nullable=False,
        default="SCHEDULED",
        server_default="SCHEDULED",
        index=True,
    )
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )
