from sqlalchemy import Boolean, Column, Date, ForeignKey, Integer, String, Text, Time

from backend.database import Base


class Event(Base):
    """Event/workshop details; `event_type` is exposed as `type` by the API."""

    __tablename__ = "events"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    date = Column(Date, nullable=False, index=True)
    time = Column(Time, nullable=False)
    venue = Column(String(200), nullable=False)
    event_type = Column(String(50), nullable=False)
    status = Column(String(20), nullable=False, default="Draft")
    college_id = Column(Integer, ForeignKey("colleges.id"), nullable=True, index=True)
    category = Column(String(50), nullable=True)
    mode = Column(String(20), nullable=True)
    meeting_link = Column(String(2048), nullable=True)
    registration_deadline = Column(Date, nullable=True)
    seat_limit = Column(Integer, nullable=True)
    eligibility = Column(Text, nullable=True)
    organizer = Column(String(150), nullable=True)

    @property
    def type(self) -> str:
        """Match the event form's `type` property without renaming the DB column."""
        return self.event_type
