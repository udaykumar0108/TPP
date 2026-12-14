from sqlalchemy import (
    CheckConstraint,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship

from backend.database import Base


class LiveProject(Base):
    """Industry-sponsored live project posted by HR or TPO partners."""

    __tablename__ = "live_projects"
    __table_args__ = (
        CheckConstraint(
            "status IN ('Draft', 'Published', 'In Progress', 'Completed', 'Archived')",
            name="ck_live_projects_valid_status",
        ),
        CheckConstraint(
            "team_size >= 1 AND team_size <= 50",
            name="ck_live_projects_team_size",
        ),
        CheckConstraint(
            "completion_percentage >= 0 AND completion_percentage <= 100",
            name="ck_live_projects_completion",
        ),
    )

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    client_name = Column(String(150), nullable=False)
    domain = Column(String(120), nullable=False, index=True)
    business_description = Column(Text, nullable=False)
    scope = Column(Text, nullable=False)
    deliverables_summary = Column(Text, nullable=False)
    technologies = Column(JSONB, nullable=False, default=list, server_default="[]")
    duration = Column(String(80), nullable=False)
    team_size = Column(Integer, nullable=False, default=4, server_default="4")
    required_roles = Column(JSONB, nullable=False, default=list, server_default="[]")
    mentor_name = Column(String(150), nullable=True)
    mentor_email = Column(String(255), nullable=True)
    company_id = Column(
        Integer, ForeignKey("companies.id", ondelete="SET NULL"), nullable=True, index=True
    )
    college_id = Column(
        Integer, ForeignKey("colleges.id", ondelete="SET NULL"), nullable=True, index=True
    )
    owner_user_id = Column(
        Integer, ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    status = Column(
        String(30), nullable=False, default="Draft", server_default="Draft", index=True
    )
    completion_percentage = Column(
        Integer, nullable=False, default=0, server_default="0"
    )
    deadline = Column(Date, nullable=True)
    created_at = Column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    company = relationship("Company")
    college = relationship("College")
    owner = relationship("User", foreign_keys=[owner_user_id])


class ProjectApplication(Base):
    """Student application to join a live industry project."""

    __tablename__ = "project_applications"
    __table_args__ = (
        UniqueConstraint("project_id", "student_id", name="uq_project_application_student"),
        CheckConstraint(
            "status IN ('Pending', 'Selected', 'Rejected', 'Withdrawn')",
            name="ck_project_applications_valid_status",
        ),
    )

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(
        Integer, ForeignKey("live_projects.id", ondelete="CASCADE"), nullable=False, index=True
    )
    student_id = Column(
        Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True
    )
    student_user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    preferred_role = Column(String(100), nullable=True)
    statement = Column(Text, nullable=True)
    status = Column(
        String(30), nullable=False, default="Pending", server_default="Pending", index=True
    )
    applied_at = Column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    reviewed_at = Column(DateTime(timezone=True), nullable=True)

    project = relationship("LiveProject")
    student = relationship("Student")
    student_user = relationship("User", foreign_keys=[student_user_id])


class ProjectTeamMember(Base):
    """Selected student participant on a live project team."""

    __tablename__ = "project_team_members"
    __table_args__ = (
        UniqueConstraint("project_id", "student_id", name="uq_project_team_student"),
    )

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(
        Integer, ForeignKey("live_projects.id", ondelete="CASCADE"), nullable=False, index=True
    )
    student_id = Column(
        Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True
    )
    student_user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    role_title = Column(String(100), nullable=False)
    joined_at = Column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    project = relationship("LiveProject")
    student = relationship("Student")
    student_user = relationship("User", foreign_keys=[student_user_id])


class ProjectTask(Base):
    """Work item assigned within a live project workspace."""

    __tablename__ = "project_tasks"
    __table_args__ = (
        CheckConstraint(
            "status IN ('To Do', 'In Progress', 'In Review', 'Done')",
            name="ck_project_tasks_valid_status",
        ),
        CheckConstraint(
            "priority IN ('Low', 'Medium', 'High')",
            name="ck_project_tasks_valid_priority",
        ),
    )

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(
        Integer, ForeignKey("live_projects.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    assigned_to_student_id = Column(
        Integer, ForeignKey("students.id", ondelete="SET NULL"), nullable=True, index=True
    )
    status = Column(
        String(30), nullable=False, default="To Do", server_default="To Do", index=True
    )
    priority = Column(
        String(20), nullable=False, default="Medium", server_default="Medium"
    )
    due_date = Column(Date, nullable=True)
    created_by_user_id = Column(
        Integer, ForeignKey("users.id", ondelete="RESTRICT"), nullable=False
    )
    created_at = Column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    project = relationship("LiveProject")
    assignee = relationship("Student")
    created_by = relationship("User", foreign_keys=[created_by_user_id])


class ProjectProgressUpdate(Base):
    """Periodic progress log recorded by project participants or owners."""

    __tablename__ = "project_progress_updates"
    __table_args__ = (
        CheckConstraint(
            "completion_percentage >= 0 AND completion_percentage <= 100",
            name="ck_project_progress_completion",
        ),
    )

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(
        Integer, ForeignKey("live_projects.id", ondelete="CASCADE"), nullable=False, index=True
    )
    author_user_id = Column(
        Integer, ForeignKey("users.id", ondelete="RESTRICT"), nullable=False
    )
    summary = Column(Text, nullable=False)
    completion_percentage = Column(Integer, nullable=False, default=0, server_default="0")
    blockers = Column(Text, nullable=True)
    created_at = Column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    project = relationship("LiveProject")
    author = relationship("User", foreign_keys=[author_user_id])


class ProjectDeliverable(Base):
    """Deliverable submission and mentor/partner review feedback."""

    __tablename__ = "project_deliverables"
    __table_args__ = (
        CheckConstraint(
            "status IN ('Submitted', 'Approved', 'Changes Requested', 'Rejected')",
            name="ck_project_deliverables_valid_status",
        ),
    )

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(
        Integer, ForeignKey("live_projects.id", ondelete="CASCADE"), nullable=False, index=True
    )
    submitted_by_user_id = Column(
        Integer, ForeignKey("users.id", ondelete="RESTRICT"), nullable=False
    )
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    submission_url = Column(String(2048), nullable=False)
    status = Column(
        String(30), nullable=False, default="Submitted", server_default="Submitted", index=True
    )
    feedback = Column(Text, nullable=True)
    reviewed_by_user_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    submitted_at = Column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    reviewed_at = Column(DateTime(timezone=True), nullable=True)

    project = relationship("LiveProject")
    submitted_by = relationship("User", foreign_keys=[submitted_by_user_id])
    reviewed_by = relationship("User", foreign_keys=[reviewed_by_user_id])
