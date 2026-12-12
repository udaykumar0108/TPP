"""Require a status for every job.

Revision ID: b6c4e82a1d70
Revises: 8c24d1f6a903
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "b6c4e82a1d70"
down_revision: Union[str, Sequence[str], None] = "8c24d1f6a903"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Backfill legacy NULL values before enforcing the model constraint."""
    connection = op.get_bind()
    connection.execute(sa.text("LOCK TABLE jobs IN ACCESS EXCLUSIVE MODE"))
    has_null_status = connection.execute(
        sa.text("SELECT EXISTS (SELECT 1 FROM jobs WHERE status IS NULL)")
    ).scalar_one()
    if has_null_status:
        connection.execute(
            sa.text("UPDATE jobs SET status = 'Draft' WHERE status IS NULL")
        )
    op.alter_column(
        "jobs",
        "status",
        existing_type=sa.String(length=30),
        existing_nullable=True,
        nullable=False,
    )


def downgrade() -> None:
    """Restore nullable status without changing stored values."""
    op.alter_column(
        "jobs",
        "status",
        existing_type=sa.String(length=30),
        existing_nullable=False,
        nullable=True,
    )
