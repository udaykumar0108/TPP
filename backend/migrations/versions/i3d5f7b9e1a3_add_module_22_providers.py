"""Add Module 22 Opportunity Provider & Training Partner tables.

Revision ID: i3d5f7b9e1a3
Revises: h2c4e6a8d0f1
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "i3d5f7b9e1a3"
down_revision: Union[str, Sequence[str], None] = "h2c4e6a8d0f1"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "providers",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("organization_name", sa.String(length=255), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("phone", sa.String(length=30), nullable=False),
        sa.Column("website", sa.String(length=255), nullable=True),
        sa.Column("provider_type", sa.String(length=100), nullable=False),
        sa.Column(
            "categories",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default="[]",
            nullable=False,
        ),
        sa.Column("address", sa.Text(), nullable=False),
        sa.Column("city", sa.String(length=100), nullable=True),
        sa.Column("state", sa.String(length=100), nullable=True),
        sa.Column("country", sa.String(length=100), nullable=True),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("verification_document_storage_key", sa.String(length=80), nullable=True),
        sa.Column("verification_document_file_name", sa.String(length=255), nullable=True),
        sa.Column("verification_document_content_type", sa.String(length=100), nullable=True),
        sa.Column("verification_document_size_bytes", sa.Integer(), nullable=True),
        sa.Column("status", sa.String(length=30), server_default="PENDING", nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.CheckConstraint(
            "status IN ('PENDING', 'APPROVED', 'REJECTED', 'NEEDS_CORRECTION', 'SUSPENDED', 'DISABLED')",
            name="ck_providers_valid_status",
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("email", name="uq_providers_email"),
    )
    op.create_index("ix_providers_id", "providers", ["id"])
    op.create_index("ix_providers_organization_name", "providers", ["organization_name"])
    op.create_index("ix_providers_email", "providers", ["email"])
    op.create_index("ix_providers_status", "providers", ["status"])

    op.add_column("users", sa.Column("provider_id", sa.Integer(), nullable=True))
    op.create_foreign_key(
        "fk_users_provider_id_providers",
        "users",
        "providers",
        ["provider_id"],
        ["id"],
        ondelete="SET NULL",
    )
    op.create_index("ix_users_provider_id", "users", ["provider_id"])

    op.create_table(
        "provider_verification_history",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("provider_id", sa.Integer(), nullable=False),
        sa.Column("admin_user_id", sa.Integer(), nullable=False),
        sa.Column("action", sa.String(length=50), nullable=False),
        sa.Column("previous_status", sa.String(length=30), nullable=True),
        sa.Column("new_status", sa.String(length=30), nullable=False),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["provider_id"], ["providers.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["admin_user_id"], ["users.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_provider_verification_history_id", "provider_verification_history", ["id"])
    op.create_index("ix_provider_verification_history_provider_id", "provider_verification_history", ["provider_id"])
    op.create_index("ix_provider_verification_history_admin_user_id", "provider_verification_history", ["admin_user_id"])

    op.create_table(
        "provider_opportunities",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("provider_id", sa.Integer(), nullable=False),
        sa.Column("created_by_user_id", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=150), nullable=False),
        sa.Column("category", sa.String(length=100), nullable=False),
        sa.Column("location", sa.String(length=150), nullable=True),
        sa.Column("mode", sa.String(length=30), server_default="Online", nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("eligibility", sa.Text(), nullable=True),
        sa.Column("deadline", sa.Date(), nullable=True),
        sa.Column("status", sa.String(length=30), server_default="Draft", nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.CheckConstraint(
            "status IN ('Draft', 'Published', 'Closed')",
            name="ck_provider_opportunities_valid_status",
        ),
        sa.CheckConstraint(
            "mode IN ('Online', 'Offline', 'Hybrid')",
            name="ck_provider_opportunities_valid_mode",
        ),
        sa.ForeignKeyConstraint(["provider_id"], ["providers.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["created_by_user_id"], ["users.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_provider_opportunities_id", "provider_opportunities", ["id"])
    op.create_index("ix_provider_opportunities_provider_id", "provider_opportunities", ["provider_id"])
    op.create_index("ix_provider_opportunities_category", "provider_opportunities", ["category"])
    op.create_index("ix_provider_opportunities_status", "provider_opportunities", ["status"])


def downgrade() -> None:
    op.drop_index("ix_provider_opportunities_status", table_name="provider_opportunities")
    op.drop_index("ix_provider_opportunities_category", table_name="provider_opportunities")
    op.drop_index("ix_provider_opportunities_provider_id", table_name="provider_opportunities")
    op.drop_index("ix_provider_opportunities_id", table_name="provider_opportunities")
    op.drop_table("provider_opportunities")

    op.drop_index("ix_provider_verification_history_admin_user_id", table_name="provider_verification_history")
    op.drop_index("ix_provider_verification_history_provider_id", table_name="provider_verification_history")
    op.drop_index("ix_provider_verification_history_id", table_name="provider_verification_history")
    op.drop_table("provider_verification_history")

    op.drop_index("ix_users_provider_id", table_name="users")
    op.drop_constraint("fk_users_provider_id_providers", "users", type_="foreignkey")
    op.drop_column("users", "provider_id")

    op.drop_index("ix_providers_status", table_name="providers")
    op.drop_index("ix_providers_email", table_name="providers")
    op.drop_index("ix_providers_organization_name", table_name="providers")
    op.drop_index("ix_providers_id", table_name="providers")
    op.drop_table("providers")
