"""Add refresh/reset verification tokens and platform administration data.

Revision ID: 8c24d1f6a903
Revises: f3b7a2c91d40
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "8c24d1f6a903"
down_revision: Union[str, Sequence[str], None] = "f3b7a2c91d40"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "companies",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("company_name", sa.String(length=255), nullable=False),
        sa.Column("website", sa.String(length=255), nullable=False),
        sa.Column("industry", sa.String(length=150), nullable=False),
        sa.Column("recruitment_email", sa.String(length=255), nullable=False),
        sa.Column("company_size", sa.String(length=100), nullable=True),
        sa.Column("headquarters", sa.String(length=255), nullable=False),
        sa.Column("country", sa.String(length=100), nullable=False),
        sa.Column("verification_document_storage_key", sa.String(length=80), nullable=True),
        sa.Column("verification_document_file_name", sa.String(length=255), nullable=True),
        sa.Column("verification_document_content_type", sa.String(length=100), nullable=True),
        sa.Column("verification_document_size_bytes", sa.Integer(), nullable=True),
        sa.Column("status", sa.String(length=30), server_default="Pending", nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_companies_id", "companies", ["id"])
    op.create_index("ix_companies_company_name", "companies", ["company_name"])

    op.add_column(
        "users",
        sa.Column("company_id", sa.Integer(), nullable=True),
    )
    op.add_column(
        "users",
        sa.Column(
            "account_status",
            sa.String(length=30),
            server_default="Active",
            nullable=False,
        ),
    )
    op.add_column(
        "users",
        sa.Column(
            "is_active",
            sa.Boolean(),
            server_default=sa.text("true"),
            nullable=False,
        ),
    )
    op.add_column(
        "users",
        sa.Column("token_version", sa.Integer(), server_default="0", nullable=False),
    )
    op.create_foreign_key(
        "fk_users_company_id_companies",
        "users",
        "companies",
        ["company_id"],
        ["id"],
        ondelete="SET NULL",
    )
    op.create_index("ix_users_company_id", "users", ["company_id"])
    op.create_index("ix_users_account_status", "users", ["account_status"])

    for table_name in ("email_verification_tokens", "password_reset_tokens", "refresh_tokens"):
        columns = [
            sa.Column("id", sa.Integer(), nullable=False),
            sa.Column("user_id", sa.Integer(), nullable=False),
            sa.Column("token_hash", sa.String(length=64), nullable=False),
            sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        ]
        if table_name == "refresh_tokens":
            columns.append(sa.Column("revoked_at", sa.DateTime(timezone=True), nullable=True))
        else:
            columns.append(sa.Column("used_at", sa.DateTime(timezone=True), nullable=True))
        columns.extend(
            [
                sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
                sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
                sa.PrimaryKeyConstraint("id"),
                sa.UniqueConstraint("token_hash", name=f"uq_{table_name}_token_hash"),
            ]
        )
        op.create_table(table_name, *columns)
        op.create_index(f"ix_{table_name}_id", table_name, ["id"])
        op.create_index(f"ix_{table_name}_user_id", table_name, ["user_id"])
        op.create_index(f"ix_{table_name}_token_hash", table_name, ["token_hash"])

    op.create_table(
        "organization_verification_history",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("college_id", sa.Integer(), nullable=True),
        sa.Column("company_id", sa.Integer(), nullable=True),
        sa.Column("admin_user_id", sa.Integer(), nullable=False),
        sa.Column("action", sa.String(length=50), nullable=False),
        sa.Column("previous_status", sa.String(length=50), nullable=True),
        sa.Column("new_status", sa.String(length=50), nullable=False),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.CheckConstraint(
            "(college_id IS NOT NULL AND company_id IS NULL) OR "
            "(college_id IS NULL AND company_id IS NOT NULL)",
            name="ck_verification_history_one_organization",
        ),
        sa.ForeignKeyConstraint(["college_id"], ["colleges.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["company_id"], ["companies.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["admin_user_id"], ["users.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
    )
    for column in ("id", "college_id", "company_id", "admin_user_id"):
        op.create_index(
            f"ix_organization_verification_history_{column}",
            "organization_verification_history",
            [column],
        )

    op.create_table(
        "platform_settings",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("platform_name", sa.String(length=150), server_default="Training and Placement Platform", nullable=False),
        sa.Column("support_email", sa.String(length=255), nullable=True),
        sa.Column("support_phone", sa.String(length=20), nullable=True),
        sa.Column("website_url", sa.String(length=255), nullable=True),
        sa.Column("student_registration_enabled", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column("tpo_registration_enabled", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column("hr_registration_enabled", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column("require_email_verification", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("require_student_approval", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("require_tpo_hr_approval", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("minimum_password_length", sa.Integer(), server_default="8", nullable=False),
        sa.Column("access_token_expiry_minutes", sa.Integer(), server_default="30", nullable=False),
        sa.Column("refresh_token_expiry_days", sa.Integer(), server_default="7", nullable=False),
        sa.Column("email_notifications_enabled", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column("in_app_notifications_enabled", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column("maintenance_mode", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("maintenance_message", sa.Text(), nullable=True),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )


def downgrade() -> None:
    op.drop_table("platform_settings")
    for column in ("admin_user_id", "company_id", "college_id", "id"):
        op.drop_index(
            f"ix_organization_verification_history_{column}",
            table_name="organization_verification_history",
        )
    op.drop_table("organization_verification_history")
    for table_name in ("refresh_tokens", "password_reset_tokens", "email_verification_tokens"):
        op.drop_index(f"ix_{table_name}_token_hash", table_name=table_name)
        op.drop_index(f"ix_{table_name}_user_id", table_name=table_name)
        op.drop_index(f"ix_{table_name}_id", table_name=table_name)
        op.drop_table(table_name)
    op.drop_index("ix_users_account_status", table_name="users")
    op.drop_index("ix_users_company_id", table_name="users")
    op.drop_constraint("fk_users_company_id_companies", "users", type_="foreignkey")
    op.drop_column("users", "token_version")
    op.drop_column("users", "is_active")
    op.drop_column("users", "account_status")
    op.drop_column("users", "company_id")
    op.drop_index("ix_companies_company_name", table_name="companies")
    op.drop_index("ix_companies_id", table_name="companies")
    op.drop_table("companies")
