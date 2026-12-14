"""Add Module 17 Live Industry Projects tables.

Revision ID: h2c4e6a8d0f1
Revises: g1b3d5f7a9c2
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "h2c4e6a8d0f1"
down_revision: Union[str, Sequence[str], None] = "g1b3d5f7a9c2"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "live_projects",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("client_name", sa.String(length=150), nullable=False),
        sa.Column("domain", sa.String(length=120), nullable=False),
        sa.Column("business_description", sa.Text(), nullable=False),
        sa.Column("scope", sa.Text(), nullable=False),
        sa.Column("deliverables_summary", sa.Text(), nullable=False),
        sa.Column(
            "technologies",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default="[]",
            nullable=False,
        ),
        sa.Column("duration", sa.String(length=80), nullable=False),
        sa.Column("team_size", sa.Integer(), server_default="4", nullable=False),
        sa.Column(
            "required_roles",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default="[]",
            nullable=False,
        ),
        sa.Column("mentor_name", sa.String(length=150), nullable=True),
        sa.Column("mentor_email", sa.String(length=255), nullable=True),
        sa.Column("company_id", sa.Integer(), nullable=True),
        sa.Column("college_id", sa.Integer(), nullable=True),
        sa.Column("owner_user_id", sa.Integer(), nullable=False),
        sa.Column("status", sa.String(length=30), server_default="Draft", nullable=False),
        sa.Column("completion_percentage", sa.Integer(), server_default="0", nullable=False),
        sa.Column("deadline", sa.Date(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.CheckConstraint(
            "status IN ('Draft', 'Published', 'In Progress', 'Completed', 'Archived')",
            name="ck_live_projects_valid_status",
        ),
        sa.CheckConstraint("team_size >= 1 AND team_size <= 50", name="ck_live_projects_team_size"),
        sa.CheckConstraint(
            "completion_percentage >= 0 AND completion_percentage <= 100",
            name="ck_live_projects_completion",
        ),
        sa.ForeignKeyConstraint(["company_id"], ["companies.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["college_id"], ["colleges.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["owner_user_id"], ["users.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_live_projects_id", "live_projects", ["id"])
    op.create_index("ix_live_projects_domain", "live_projects", ["domain"])
    op.create_index("ix_live_projects_company_id", "live_projects", ["company_id"])
    op.create_index("ix_live_projects_college_id", "live_projects", ["college_id"])
    op.create_index("ix_live_projects_owner_user_id", "live_projects", ["owner_user_id"])
    op.create_index("ix_live_projects_status", "live_projects", ["status"])

    op.create_table(
        "project_applications",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("project_id", sa.Integer(), nullable=False),
        sa.Column("student_id", sa.Integer(), nullable=False),
        sa.Column("student_user_id", sa.Integer(), nullable=False),
        sa.Column("preferred_role", sa.String(length=100), nullable=True),
        sa.Column("statement", sa.Text(), nullable=True),
        sa.Column("status", sa.String(length=30), server_default="Pending", nullable=False),
        sa.Column("applied_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("reviewed_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint(
            "status IN ('Pending', 'Selected', 'Rejected', 'Withdrawn')",
            name="ck_project_applications_valid_status",
        ),
        sa.ForeignKeyConstraint(["project_id"], ["live_projects.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["student_id"], ["students.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["student_user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("project_id", "student_id", name="uq_project_application_student"),
    )
    op.create_index("ix_project_applications_id", "project_applications", ["id"])
    op.create_index("ix_project_applications_project_id", "project_applications", ["project_id"])
    op.create_index("ix_project_applications_student_id", "project_applications", ["student_id"])
    op.create_index("ix_project_applications_student_user_id", "project_applications", ["student_user_id"])
    op.create_index("ix_project_applications_status", "project_applications", ["status"])

    op.create_table(
        "project_team_members",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("project_id", sa.Integer(), nullable=False),
        sa.Column("student_id", sa.Integer(), nullable=False),
        sa.Column("student_user_id", sa.Integer(), nullable=False),
        sa.Column("role_title", sa.String(length=100), nullable=False),
        sa.Column("joined_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["project_id"], ["live_projects.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["student_id"], ["students.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["student_user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("project_id", "student_id", name="uq_project_team_student"),
    )
    op.create_index("ix_project_team_members_id", "project_team_members", ["id"])
    op.create_index("ix_project_team_members_project_id", "project_team_members", ["project_id"])
    op.create_index("ix_project_team_members_student_id", "project_team_members", ["student_id"])
    op.create_index("ix_project_team_members_student_user_id", "project_team_members", ["student_user_id"])

    op.create_table(
        "project_tasks",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("project_id", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("assigned_to_student_id", sa.Integer(), nullable=True),
        sa.Column("status", sa.String(length=30), server_default="To Do", nullable=False),
        sa.Column("priority", sa.String(length=20), server_default="Medium", nullable=False),
        sa.Column("due_date", sa.Date(), nullable=True),
        sa.Column("created_by_user_id", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.CheckConstraint(
            "status IN ('To Do', 'In Progress', 'In Review', 'Done')",
            name="ck_project_tasks_valid_status",
        ),
        sa.CheckConstraint(
            "priority IN ('Low', 'Medium', 'High')",
            name="ck_project_tasks_valid_priority",
        ),
        sa.ForeignKeyConstraint(["project_id"], ["live_projects.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["assigned_to_student_id"], ["students.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["created_by_user_id"], ["users.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_project_tasks_id", "project_tasks", ["id"])
    op.create_index("ix_project_tasks_project_id", "project_tasks", ["project_id"])
    op.create_index("ix_project_tasks_assigned_to_student_id", "project_tasks", ["assigned_to_student_id"])
    op.create_index("ix_project_tasks_status", "project_tasks", ["status"])

    op.create_table(
        "project_progress_updates",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("project_id", sa.Integer(), nullable=False),
        sa.Column("author_user_id", sa.Integer(), nullable=False),
        sa.Column("summary", sa.Text(), nullable=False),
        sa.Column("completion_percentage", sa.Integer(), server_default="0", nullable=False),
        sa.Column("blockers", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.CheckConstraint(
            "completion_percentage >= 0 AND completion_percentage <= 100",
            name="ck_project_progress_completion",
        ),
        sa.ForeignKeyConstraint(["project_id"], ["live_projects.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["author_user_id"], ["users.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_project_progress_updates_id", "project_progress_updates", ["id"])
    op.create_index("ix_project_progress_updates_project_id", "project_progress_updates", ["project_id"])

    op.create_table(
        "project_deliverables",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("project_id", sa.Integer(), nullable=False),
        sa.Column("submitted_by_user_id", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("submission_url", sa.String(length=2048), nullable=False),
        sa.Column("status", sa.String(length=30), server_default="Submitted", nullable=False),
        sa.Column("feedback", sa.Text(), nullable=True),
        sa.Column("reviewed_by_user_id", sa.Integer(), nullable=True),
        sa.Column("submitted_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("reviewed_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint(
            "status IN ('Submitted', 'Approved', 'Changes Requested', 'Rejected')",
            name="ck_project_deliverables_valid_status",
        ),
        sa.ForeignKeyConstraint(["project_id"], ["live_projects.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["submitted_by_user_id"], ["users.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["reviewed_by_user_id"], ["users.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_project_deliverables_id", "project_deliverables", ["id"])
    op.create_index("ix_project_deliverables_project_id", "project_deliverables", ["project_id"])
    op.create_index("ix_project_deliverables_status", "project_deliverables", ["status"])


def downgrade() -> None:
    op.drop_index("ix_project_deliverables_status", table_name="project_deliverables")
    op.drop_index("ix_project_deliverables_project_id", table_name="project_deliverables")
    op.drop_index("ix_project_deliverables_id", table_name="project_deliverables")
    op.drop_table("project_deliverables")

    op.drop_index("ix_project_progress_updates_project_id", table_name="project_progress_updates")
    op.drop_index("ix_project_progress_updates_id", table_name="project_progress_updates")
    op.drop_table("project_progress_updates")

    op.drop_index("ix_project_tasks_status", table_name="project_tasks")
    op.drop_index("ix_project_tasks_assigned_to_student_id", table_name="project_tasks")
    op.drop_index("ix_project_tasks_project_id", table_name="project_tasks")
    op.drop_index("ix_project_tasks_id", table_name="project_tasks")
    op.drop_table("project_tasks")

    op.drop_index("ix_project_team_members_student_user_id", table_name="project_team_members")
    op.drop_index("ix_project_team_members_student_id", table_name="project_team_members")
    op.drop_index("ix_project_team_members_project_id", table_name="project_team_members")
    op.drop_index("ix_project_team_members_id", table_name="project_team_members")
    op.drop_table("project_team_members")

    op.drop_index("ix_project_applications_status", table_name="project_applications")
    op.drop_index("ix_project_applications_student_user_id", table_name="project_applications")
    op.drop_index("ix_project_applications_student_id", table_name="project_applications")
    op.drop_index("ix_project_applications_project_id", table_name="project_applications")
    op.drop_index("ix_project_applications_id", table_name="project_applications")
    op.drop_table("project_applications")

    op.drop_index("ix_live_projects_status", table_name="live_projects")
    op.drop_index("ix_live_projects_owner_user_id", table_name="live_projects")
    op.drop_index("ix_live_projects_college_id", table_name="live_projects")
    op.drop_index("ix_live_projects_company_id", table_name="live_projects")
    op.drop_index("ix_live_projects_domain", table_name="live_projects")
    op.drop_index("ix_live_projects_id", table_name="live_projects")
    op.drop_table("live_projects")
