from app.models.company import Company, CompanyStatus
from app.models.college import College, CollegeStatus
from app.models.college_profile_details import CollegeProfileDetails
from app.models.user import User, UserRole, AccountStatus

from app.models.recruiter import Recruiter
from app.models.student import Student
from app.models.jobs import Job, JobStatus
from app.models.application import Application
from app.models.interview import Interview
from app.models.interview_details import InterviewDetails
from app.models.placement import Placement
from app.models.connection import Connection, ConnectionStatus
from app.models.internship import Internship, InternshipApplication

from app.models.tpo_profile import TPOProfile
from app.models.placement_team_member import PlacementTeamMember
from app.models.hr_profile import HRProfile
from app.models.student_profile import StudentProfile
from app.models.student_roster_details import StudentRosterDetails
from app.models.email_verification import EmailVerificationToken
from app.models.password_reset import PasswordResetToken
from app.models.refresh_token import RefreshToken
from app.models.verification_history import OrganizationVerificationHistory
from app.models.platform_setting import PlatformSetting
from app.models.opportunity import (
    AttendanceStatus,
    Opportunity,
    OpportunityType,
    Participation,
    ParticipationStatus,
    Role,
    utc_now,
)
from app.models.notification import Notification, NotificationPreference
from app.models.testing_features import SavedOpportunity, StudentProfileDetails
from app.models.live_projects import (
    LiveProject,
    ProjectApplication,
    ProjectDeliverable,
    ProjectProgressUpdate,
    ProjectTask,
    ProjectTeamMember,
)


__all__ = [
    "Company",
    "CompanyStatus",
    "College",
    "CollegeStatus",
    "CollegeProfileDetails",
    "User",
    "UserRole",
    "AccountStatus",
    "Recruiter",
    "Student",
    "Job",
    "JobStatus",
    "Application",
    "Interview",
    "InterviewDetails",
    "Placement",
    "Connection",
    "ConnectionStatus",
    "Internship",
    "InternshipApplication",
    "TPOProfile",
    "PlacementTeamMember",
    "HRProfile",
    "StudentProfile",
    "StudentRosterDetails",
    "EmailVerificationToken",
    "PasswordResetToken",
    "RefreshToken",
    "OrganizationVerificationHistory",
    "PlatformSetting",
    "AttendanceStatus",
    "Opportunity",
    "OpportunityType",
    "Participation",
    "ParticipationStatus",
    "Role",
    "Notification",
    "NotificationPreference",
    "utc_now",
    "SavedOpportunity",
    "StudentProfileDetails",
    "LiveProject",
    "ProjectApplication",
    "ProjectDeliverable",
    "ProjectProgressUpdate",
    "ProjectTask",
    "ProjectTeamMember",
]
from app.models.provider import Provider, ProviderOpportunity, ProviderVerificationHistory
from app.models import learning
from app.models.contact import ContactSubmission


def _use_dashboard_tables():
    """Keep legacy public tables intact on a shared PostgreSQL installation."""
    from sqlalchemy import Enum
    from app.database import Base

    # Resolve string references against the original metadata keys before
    # changing physical SQL identifiers. ORM attribute names stay unchanged.
    for table in Base.metadata.sorted_tables:
        for fk in table.foreign_keys:
            _ = fk.column
    for table in Base.metadata.tables.values():
        table.name = "dashboard_" + table.name
        for column in table.columns:
            if isinstance(column.type, Enum) and column.type.name and not column.type.name.startswith("dashboard_"):
                column.type.name = "dashboard_" + column.type.name


import os
if os.getenv("TPP_DASHBOARD_TABLES") == "1":
    _use_dashboard_tables()
