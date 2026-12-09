
from sqlalchemy import Column, Integer, String, Text
from backend.database import Base


class College(Base):
    """Institution details linked to TPO accounts and student profiles."""

    __tablename__ = "colleges"

    id = Column(Integer, primary_key=True, index=True)

    college_name = Column(String(200), nullable=False)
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
