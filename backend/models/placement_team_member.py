from sqlalchemy import Column, ForeignKey, Integer, String

from backend.database import Base


class PlacementTeamMember(Base):
    """Contact details displayed by the placement-team management page."""

    __tablename__ = "placement_team_members"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    email = Column(String(255), nullable=False, unique=True, index=True)
    phone = Column(String(30), nullable=False)
    role = Column(String(80), nullable=False)
    college_id = Column(Integer, ForeignKey("colleges.id"), nullable=True)
