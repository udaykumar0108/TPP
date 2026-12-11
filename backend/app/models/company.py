
from datetime import datetime

from sqlalchemy import Column, Integer, String, Text, DateTime
from app.database import Base


class Company(Base):
    __tablename__ = "companies"

    id = Column(Integer, primary_key=True, index=True)

    # Company information
    company_name = Column(String(150), nullable=False)
    website = Column(String(255), nullable=True)
    industry = Column(String(100), nullable=False)
    company_size = Column(String(50), nullable=True)
    headquarters = Column(String(150), nullable=True)
    country = Column(String(100), nullable=False)
    state = Column(String(100), nullable=True)
    city = Column(String(100), nullable=True)
    location = Column(String(200), nullable=True)
    description = Column(Text, nullable=True)

    # Recruitment information
    hr_contact_name = Column(String(150), nullable=False)
    hr_designation = Column(String(100), nullable=False)
    hr_contact_email = Column(String(150), nullable=False)
    hr_contact_phone = Column(String(20), nullable=True)
    recruitment_team = Column(String(150), nullable=True)
    hiring_domains = Column(Text, nullable=True)
    hiring_locations = Column(Text, nullable=True)

    verification_status = Column(
        String(30),
        default="PENDING",
        nullable=False
    )

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(
        DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow
    )
