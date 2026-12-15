
"""add company name to jobs

Revision ID: 683c21dbf91c
Revises: 43b98b57e669
Create Date: 2026-12-11 10:24:32.930358

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '683c21dbf91c'
down_revision: Union[str, Sequence[str], None] = '43b98b57e669'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column(
        "jobs",
        sa.Column("company_name", sa.String(length=200), nullable=True),
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column("jobs", "company_name")
