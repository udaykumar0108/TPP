"""Add verification metadata, job discovery fields, saves, and applications.

Revision ID: d4a9e3f1c280
Revises: e97bc35612ac
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "d4a9e3f1c280"
down_revision: Union[str, Sequence[str], None] = "e97bc35612ac"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "colleges",
        sa.Column(
            "organization_verification_status",
            sa.String(length=20),
            nullable=False,
            server_default="Pending",
        ),
    )
    op.add_column(
        "colleges",
        sa.Column(
            "identity_review_required",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("false"),
        ),
    )
    op.add_column(
        "users",
        sa.Column(
            "email_verification_status",
            sa.String(length=20),
            nullable=False,
            server_default="Pending",
        ),
    )
    op.add_column(
        "students",
        sa.Column("backlog_count", sa.Integer(), nullable=True),
    )
    op.add_column(
        "students",
        sa.Column("experience_years", sa.Numeric(precision=5, scale=2), nullable=True),
    )

    op.add_column("jobs", sa.Column("category", sa.String(length=100), nullable=True))
    op.add_column("jobs", sa.Column("work_mode", sa.String(length=20), nullable=True))
    op.add_column("jobs", sa.Column("salary_currency", sa.String(length=3), nullable=True))
    op.add_column(
        "jobs",
        sa.Column(
            "required_skills",
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=False,
            server_default=sa.text("'[]'::jsonb"),
        ),
    )
    op.add_column(
        "jobs",
        sa.Column(
            "required_branches",
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=False,
            server_default=sa.text("'[]'::jsonb"),
        ),
    )
    op.add_column(
        "jobs",
        sa.Column(
            "graduation_years",
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=False,
            server_default=sa.text("'[]'::jsonb"),
        ),
    )
    op.add_column(
        "jobs",
        sa.Column("min_cgpa", sa.Numeric(precision=4, scale=2), nullable=True),
    )
    op.add_column("jobs", sa.Column("max_backlogs", sa.Integer(), nullable=True))
    op.add_column(
        "jobs",
        sa.Column("min_experience_years", sa.Numeric(precision=5, scale=2), nullable=True),
    )
    op.add_column(
        "jobs",
        sa.Column("max_experience_years", sa.Numeric(precision=5, scale=2), nullable=True),
    )
    op.add_column(
        "jobs",
        sa.Column(
            "experience_level",
            sa.String(length=20),
            nullable=False,
            server_default="Any",
        ),
    )
    op.add_column(
        "jobs",
        sa.Column(
            "recruitment_type",
            sa.String(length=20),
            nullable=False,
            server_default="Both",
        ),
    )
    op.add_column(
        "jobs",
        sa.Column(
            "is_walk_in",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("false"),
        ),
    )
    op.add_column(
        "jobs", sa.Column("application_url", sa.String(length=2048), nullable=True)
    )
    op.add_column(
        "jobs",
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
    )
    op.create_index("ix_jobs_category", "jobs", ["category"])
    op.create_index("ix_jobs_work_mode", "jobs", ["work_mode"])
    op.create_index("ix_jobs_status_deadline", "jobs", ["status", "deadline"])
    op.create_index(
        "ix_students_college_status", "students", ["college_id", "status"]
    )

    op.create_table(
        "job_target_colleges",
        sa.Column("job_id", sa.Integer(), nullable=False),
        sa.Column("college_id", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(
            ["job_id"], ["jobs.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["college_id"], ["colleges.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("job_id", "college_id"),
    )
    op.create_table(
        "saved_opportunities",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("student_id", sa.Integer(), nullable=False),
        sa.Column("job_id", sa.Integer(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.ForeignKeyConstraint(
            ["student_id"], ["students.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(["job_id"], ["jobs.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "student_id", "job_id", name="uq_saved_opportunity_student_job"
        ),
    )
    op.create_index(
        "ix_saved_opportunities_student_id",
        "saved_opportunities",
        ["student_id"],
    )
    op.create_index(
        "ix_saved_opportunities_job_id", "saved_opportunities", ["job_id"]
    )
    op.create_table(
        "job_applications",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("student_id", sa.Integer(), nullable=False),
        sa.Column("job_id", sa.Integer(), nullable=False),
        sa.Column(
            "status",
            sa.String(length=30),
            nullable=False,
            server_default="Applied",
        ),
        sa.Column("cover_letter", sa.Text(), nullable=True),
        sa.Column(
            "applied_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.ForeignKeyConstraint(
            ["student_id"], ["students.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["job_id"], ["jobs.id"], ondelete="RESTRICT"
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "student_id", "job_id", name="uq_job_application_student_job"
        ),
    )
    op.create_index(
        "ix_job_applications_student_id", "job_applications", ["student_id"]
    )
    op.create_index("ix_job_applications_job_id", "job_applications", ["job_id"])


def downgrade() -> None:
    op.drop_index("ix_job_applications_job_id", table_name="job_applications")
    op.drop_index("ix_job_applications_student_id", table_name="job_applications")
    op.drop_table("job_applications")
    op.drop_index("ix_saved_opportunities_job_id", table_name="saved_opportunities")
    op.drop_index(
        "ix_saved_opportunities_student_id", table_name="saved_opportunities"
    )
    op.drop_table("saved_opportunities")
    op.drop_table("job_target_colleges")

    op.drop_index("ix_students_college_status", table_name="students")
    op.drop_index("ix_jobs_status_deadline", table_name="jobs")
    op.drop_index("ix_jobs_work_mode", table_name="jobs")
    op.drop_index("ix_jobs_category", table_name="jobs")
    for column in (
        "created_at",
        "application_url",
        "is_walk_in",
        "recruitment_type",
        "experience_level",
        "max_experience_years",
        "min_experience_years",
        "max_backlogs",
        "min_cgpa",
        "graduation_years",
        "required_branches",
        "required_skills",
        "salary_currency",
        "work_mode",
        "category",
    ):
        op.drop_column("jobs", column)

    op.drop_column("students", "experience_years")
    op.drop_column("students", "backlog_count")
    op.drop_column("users", "email_verification_status")
    op.drop_column("colleges", "identity_review_required")
    op.drop_column("colleges", "organization_verification_status")
