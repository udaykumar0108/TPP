from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
    func,
)

from backend.database import Base


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    recipient_user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(200), nullable=False)
    message = Column(Text, nullable=False)
    notification_type = Column(String(50), nullable=False)
    linked_type = Column(String(50), nullable=True)
    linked_id = Column(Integer, nullable=True)
    is_read = Column(Boolean, nullable=False, default=False, server_default="false")
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())


class EventRegistration(Base):
    __tablename__ = "event_registrations"
    __table_args__ = (
        UniqueConstraint("event_id", "student_id", name="uq_event_registration_event_student"),
    )

    id = Column(Integer, primary_key=True, index=True)
    event_id = Column(Integer, ForeignKey("events.id", ondelete="CASCADE"), nullable=False, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    status = Column(String(30), nullable=False, default="Registered", server_default="Registered")
    attended = Column(Boolean, nullable=False, default=False, server_default="false")
    registered_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    completed_at = Column(DateTime(timezone=True), nullable=True)


class Participation(Base):
    __tablename__ = "participations"
    __table_args__ = (
        UniqueConstraint(
            "student_id",
            "opportunity_type",
            "opportunity_id",
            name="uq_participation_student_opportunity",
        ),
    )

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    opportunity_type = Column(String(50), nullable=False)
    opportunity_id = Column(Integer, nullable=False)
    status = Column(String(30), nullable=False, default="Registered", server_default="Registered")
    attended = Column(Boolean, nullable=False, default=False, server_default="false")
    registered_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    completed_at = Column(DateTime(timezone=True), nullable=True)
    certificate_reference = Column(String(255), nullable=True)
