"""Add Module 5 job degree, stages, contact info, and recruiter_id.

Revision ID: g1b3d5f7a9c2
Revises: f9a2c4e8b1d0
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "g1b3d5f7a9c2"
down_revision: Union[str, Sequence[str], None] = "f9a2c4e8b1d0"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("jobs", sa.Column("degree", sa.String(length=150), nullable=True))
    op.add_column(
        "jobs",
        sa.Column(
            "recruitment_stages",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default="[]",
            nullable=False,
        ),
    )
    op.add_column(
        "jobs",
        sa.Column("contact_information", sa.String(length=255), nullable=True),
    )
    op.add_column("jobs", sa.Column("recruiter_id", sa.Integer(), nullable=True))
    op.create_foreign_key(
        "fk_jobs_recruiter_id_users",
        "jobs",
        "users",
        ["recruiter_id"],
        ["id"],
        ondelete="SET NULL",
    )
    op.create_index("ix_jobs_recruiter_id", "jobs", ["recruiter_id"])


def downgrade() -> None:
    op.drop_index("ix_jobs_recruiter_id", table_name="jobs")
    op.drop_constraint("fk_jobs_recruiter_id_users", "jobs", type_="foreignkey")
    op.drop_column("jobs", "recruiter_id")
    op.drop_column("jobs", "contact_information")
    op.drop_column("jobs", "recruitment_stages")
    op.drop_column("jobs", "degree")
