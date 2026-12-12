"""Add organization-scoped college and HR connection requests."""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "d38a4e91c2f7"
down_revision: Union[str, Sequence[str], None] = "b6c4e82a1d70"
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
        sa.Column(
            "status",
            sa.String(length=20),
            server_default="PENDING",
            nullable=False,
        ),
        sa.Column(
            "requested_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column("decision_by_user_id", sa.Integer(), nullable=True),
        sa.Column("decided_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("cancelled_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.CheckConstraint(
            "status IN ('PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED')",
            name="ck_connections_status",
        ),
        sa.ForeignKeyConstraint(
            ["company_id"], ["companies.id"], ondelete="RESTRICT"
        ),
        sa.ForeignKeyConstraint(
            ["college_id"], ["colleges.id"], ondelete="RESTRICT"
        ),
        sa.ForeignKeyConstraint(
            ["initiated_by_user_id"], ["users.id"], ondelete="RESTRICT"
        ),
        sa.ForeignKeyConstraint(
            ["decision_by_user_id"], ["users.id"], ondelete="RESTRICT"
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_connections_id", "connections", ["id"], unique=False)
    op.create_index(
        "ix_connections_company_requested_at",
        "connections",
        ["company_id", "requested_at"],
        unique=False,
    )
    op.create_index(
        "ix_connections_college_requested_at",
        "connections",
        ["college_id", "requested_at"],
        unique=False,
    )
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
    op.drop_index(
        "ix_connections_college_requested_at",
        table_name="connections",
    )
    op.drop_index(
        "ix_connections_company_requested_at",
        table_name="connections",
    )
    op.drop_index("ix_connections_id", table_name="connections")
    op.drop_table("connections")
