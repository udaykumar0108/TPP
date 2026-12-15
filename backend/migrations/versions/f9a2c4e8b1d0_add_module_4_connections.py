"""Add Module 4 College-HR connections table.

Revision ID: f9a2c4e8b1d0
Revises: e2f8a1c3d4b5
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "f9a2c4e8b1d0"
down_revision: Union[str, Sequence[str], None] = "e2f8a1c3d4b5"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "connections",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("company_id", sa.Integer(), nullable=False),
        sa.Column("college_id", sa.Integer(), nullable=False),
        sa.Column("initiated_by_user_id", sa.Integer(), nullable=False),
        sa.Column("message", sa.Text(), nullable=True),
        sa.Column("decision_notes", sa.Text(), nullable=True),
        sa.Column("status", sa.String(length=20), server_default="PENDING", nullable=False),
        sa.Column("requested_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("decision_by_user_id", sa.Integer(), nullable=True),
        sa.Column("decided_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("cancelled_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.CheckConstraint(
            "status IN ('PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED', 'INACTIVE')",
            name="ck_connections_valid_status",
        ),
        sa.ForeignKeyConstraint(["company_id"], ["companies.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["college_id"], ["colleges.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["initiated_by_user_id"], ["users.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["decision_by_user_id"], ["users.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_connections_id", "connections", ["id"])
    op.create_index("ix_connections_company_id", "connections", ["company_id"])
    op.create_index("ix_connections_college_id", "connections", ["college_id"])
    op.create_index("ix_connections_initiated_by_user_id", "connections", ["initiated_by_user_id"])
    op.create_index("ix_connections_status", "connections", ["status"])
    op.create_index("ix_connections_company_college", "connections", ["company_id", "college_id"])
    op.create_index(
        "uq_connections_pending_pair",
        "connections",
        ["company_id", "college_id"],
        unique=True,
        postgresql_where=sa.text("status = 'PENDING'"),
    )
    op.create_index(
        "uq_connections_accepted_pair",
        "connections",
        ["company_id", "college_id"],
        unique=True,
        postgresql_where=sa.text("status = 'ACCEPTED'"),
    )


def downgrade() -> None:
    op.drop_index("uq_connections_accepted_pair", table_name="connections")
    op.drop_index("uq_connections_pending_pair", table_name="connections")
    op.drop_index("ix_connections_company_college", table_name="connections")
    op.drop_index("ix_connections_status", table_name="connections")
    op.drop_index("ix_connections_initiated_by_user_id", table_name="connections")
    op.drop_index("ix_connections_college_id", table_name="connections")
    op.drop_index("ix_connections_company_id", table_name="connections")
    op.drop_index("ix_connections_id", table_name="connections")
    op.drop_table("connections")
