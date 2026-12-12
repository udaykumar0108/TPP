"""Import all ORM models so SQLAlchemy metadata and Alembic can discover them."""

from backend.models.event import Event
from backend.models.job import Job
from backend.models.college import College
from backend.models.connection import Connection, ConnectionStatus
from backend.models.opportunity import (
    JobApplication,
    JobApplicationStatusHistory,
    SavedOpportunity,
)
from backend.models.platform import (
    Company,
    EmailVerificationToken,
    OrganizationVerificationHistory,
    PasswordResetToken,
    PlatformSetting,
    RefreshToken,
)
from backend.models.placement_team_member import PlacementTeamMember
from backend.models.student import Student
from backend.models.user import User

__all__ = [
    "College",
    "Company",
    "Connection",
    "ConnectionStatus",
    "EmailVerificationToken",
    "Event",
    "Job",
    "JobApplication",
    "JobApplicationStatusHistory",
    "OrganizationVerificationHistory",
    "PasswordResetToken",
    "PlatformSetting",
    "PlacementTeamMember",
    "SavedOpportunity",
    "RefreshToken",
    "Student",
    "User",
]