"""Import all ORM models so SQLAlchemy metadata and Alembic can discover them."""

from backend.models.event import Event
from backend.models.job import Job
from backend.models.college import College
from backend.models.placement_team_member import PlacementTeamMember
from backend.models.student import Student
from backend.models.user import User

__all__ = [
    "College",
    "Event",
    "Job",
    "PlacementTeamMember",
    "Student",
    "User",
]