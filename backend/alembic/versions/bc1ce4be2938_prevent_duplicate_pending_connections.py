
"""prevent duplicate pending connections

Revision ID: bc1ce4be2938
Revises: c6a209b7901c
"""

import sqlalchemy as sa
from alembic import op

revision = "bc1ce4be2938"
down_revision = "c6a209b7901c"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_index(
        "uq_connections_pending_company_college",
        "connections",
        ["company_id", "college_id"],
        unique=True,
        postgresql_where=sa.text("status = 'PENDING'"),
    )


def downgrade() -> None:
    op.drop_index(
        "uq_connections_pending_company_college",
        table_name="connections",
    )
