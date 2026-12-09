
from sqlalchemy import Column, Date, Integer, String, Text
from backend.database import Base


class Job(Base):
    """Job opening fields shared by the careers and student opportunity pages."""

    __tablename__ = "jobs"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(150), nullable=False)
    company = Column(String(150), nullable=False)
    location = Column(String(150), nullable=True)
    job_type = Column(String(50), nullable=True)
    salary = Column(String(100), nullable=True)
    eligibility = Column(Text, nullable=True)
    description = Column(Text, nullable=False)
    deadline = Column(Date, nullable=True)
    status = Column(String(30), default="Active")
