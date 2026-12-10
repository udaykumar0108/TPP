"""Associate jobs and events with the managing college.

Revision ID: e97bc35612ac
Revises: c718a1d2f905
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "e97bc35612ac"
down_revision: Union[str, Sequence[str], None] = "c718a1d2f905"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "jobs",
        sa.Column("college_id", sa.Integer(), nullable=True),
    )
    op.create_foreign_key(
        "fk_jobs_college_id_colleges",
        "jobs",
        "colleges",
        ["college_id"],
        ["id"],
    )
    op.create_index("ix_jobs_college_id", "jobs", ["college_id"])
    op.add_column(
        "events",
        sa.Column("college_id", sa.Integer(), nullable=True),
    )
    op.create_foreign_key(
        "fk_events_college_id_colleges",
        "events",
        "colleges",
        ["college_id"],
        ["id"],
    )
    op.create_index("ix_events_college_id", "events", ["college_id"])


def downgrade() -> None:
    op.drop_index("ix_events_college_id", table_name="events")
    op.drop_constraint("fk_events_college_id_colleges", "events", type_="foreignkey")
    op.drop_column("events", "college_id")
    op.drop_index("ix_jobs_college_id", table_name="jobs")
    op.drop_constraint("fk_jobs_college_id_colleges", "jobs", type_="foreignkey")
    op.drop_column("jobs", "college_id")
