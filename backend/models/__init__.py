"""Import all ORM models so SQLAlchemy metadata and Alembic can discover them."""

from backend.models.event import Event
from backend.models.job import Job
from backend.models.college import College
from backend.models.connection import Connection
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
from backend.models.provider import (
    Provider,
    ProviderOpportunity,
    ProviderVerificationHistory,
)
from backend.models.student import Student
from backend.models.user import User
from backend.models.modules import EventRegistration, Notification, Participation
from backend.models.interview import Interview
from backend.models.live_project import (
    LiveProject,
    ProjectApplication,
    ProjectDeliverable,
    ProjectProgressUpdate,
    ProjectTask,
    ProjectTeamMember,
)

__all__ = [
    "College",
    "Company",
    "Connection",
    "EmailVerificationToken",
    "Event",
    "Job",
    "JobApplication",
    "JobApplicationStatusHistory",
    "LiveProject",
    "OrganizationVerificationHistory",
    "PasswordResetToken",
    "PlatformSetting",
    "PlacementTeamMember",
    "ProjectApplication",
    "ProjectDeliverable",
    "ProjectProgressUpdate",
    "ProjectTask",
    "ProjectTeamMember",
    "Provider",
    "ProviderOpportunity",
    "ProviderVerificationHistory",
    "SavedOpportunity",
    "RefreshToken",
    "Student",
    "User",
    "Notification",
    "EventRegistration",
    "Participation",
    "Interview",
]