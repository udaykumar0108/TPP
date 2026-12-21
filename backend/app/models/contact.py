from sqlalchemy import JSON, Column, DateTime, Integer, String, Text, func

from app.db.base import Base


class ContactSubmission(Base):
    __tablename__ = "contact_submissions"

    id = Column(Integer, primary_key=True)
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    role = Column(String(16), nullable=False)
    name = Column(String(201), nullable=False)
    email = Column(String(254), nullable=False)
    phone = Column(String(40))
    details = Column(JSON, nullable=False)
    message = Column(Text)

