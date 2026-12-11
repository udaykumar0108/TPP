
"""add job eligibility fields

Revision ID: 43b98b57e669
Revises: 17460c223a72
Create Date: 2026-12-11 09:20:31.071402

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '43b98b57e669'
down_revision: Union[str, Sequence[str], None] = '17460c223a72'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""

    op.add_column(
        'jobs',
        sa.Column('degree', sa.String(length=100), nullable=True)
    )

    op.add_column(
        'jobs',
        sa.Column('branches', sa.JSON(), nullable=True)
    )

    op.add_column(
        'jobs',
        sa.Column('graduation_years', sa.JSON(), nullable=True)
    )

    op.add_column(
        'jobs',
        sa.Column('cgpa', sa.Numeric(precision=4, scale=2), nullable=True)
    )

    op.add_column(
        'jobs',
        sa.Column('backlogs', sa.String(length=100), nullable=True)
    )

    op.add_column(
        'jobs',
        sa.Column('experience', sa.String(length=100), nullable=True)
    )

    op.add_column(
        'jobs',
        sa.Column('target_colleges', sa.JSON(), nullable=True)
    )

    op.add_column(
        'jobs',
        sa.Column(
            'visibility',
            sa.String(length=20),
            server_default='Public',
            nullable=False
        )
    )


def downgrade() -> None:
    """Downgrade schema."""

    op.drop_column('jobs', 'visibility')
    op.drop_column('jobs', 'target_colleges')
    op.drop_column('jobs', 'experience')
    op.drop_column('jobs', 'backlogs')
    op.drop_column('jobs', 'cgpa')
    op.drop_column('jobs', 'graduation_years')
    op.drop_column('jobs', 'branches')
    op.drop_column('jobs', 'degree')
