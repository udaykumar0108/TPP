"""Add secure college upload metadata and application status history.

Revision ID: f3b7a2c91d40
Revises: d4a9e3f1c280
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "f3b7a2c91d40"
down_revision: Union[str, Sequence[str], None] = "d4a9e3f1c280"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("users", sa.Column("designation", sa.String(length=150), nullable=True))
    for prefix in ("logo", "verification_document"):
        op.add_column(
            "colleges",
            sa.Column(f"{prefix}_storage_key", sa.String(length=80), nullable=True),
        )
        op.add_column(
            "colleges",
            sa.Column(f"{prefix}_file_name", sa.String(length=255), nullable=True),
        )
        op.add_column(
            "colleges",
            sa.Column(f"{prefix}_content_type", sa.String(length=100), nullable=True),
        )
        op.add_column(
            "colleges",
            sa.Column(f"{prefix}_size_bytes", sa.Integer(), nullable=True),
        )

    op.alter_column("jobs", "status", existing_type=sa.String(length=30), server_default="Draft")
    op.create_table(
        "job_application_status_history",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("application_id", sa.Integer(), nullable=False),
        sa.Column("previous_status", sa.String(length=30), nullable=True),
        sa.Column("status", sa.String(length=30), nullable=False),
        sa.Column("changed_by_user_id", sa.Integer(), nullable=False),
        sa.Column(
            "changed_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.ForeignKeyConstraint(
            ["application_id"], ["job_applications.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["changed_by_user_id"], ["users.id"], ondelete="RESTRICT"
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_job_application_status_history_id",
        "job_application_status_history",
        ["id"],
    )
    op.create_index(
        "ix_job_application_status_history_application_id",
        "job_application_status_history",
        ["application_id"],
    )


def downgrade() -> None:
    op.drop_index(
        "ix_job_application_status_history_application_id",
        table_name="job_application_status_history",
    )
    op.drop_index(
        "ix_job_application_status_history_id",
        table_name="job_application_status_history",
    )
    op.drop_table("job_application_status_history")
    op.alter_column("jobs", "status", existing_type=sa.String(length=30), server_default=None)
    for prefix in ("verification_document", "logo"):
        op.drop_column("colleges", f"{prefix}_size_bytes")
        op.drop_column("colleges", f"{prefix}_content_type")
        op.drop_column("colleges", f"{prefix}_file_name")
        op.drop_column("colleges", f"{prefix}_storage_key")
    op.drop_column("users", "designation")
