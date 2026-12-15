
"""add email verification tokens

Revision ID: 2d98e9023a33
Revises: 201854a54156
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "2d98e9023a33"
down_revision: Union[str, Sequence[str], None] = "201854a54156"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:

    # Add new account statuses to the existing PostgreSQL enum.
    op.execute(
        "ALTER TYPE account_status "
        "ADD VALUE IF NOT EXISTS 'PENDING_EMAIL'"
    )

    op.execute(
        "ALTER TYPE account_status "
        "ADD VALUE IF NOT EXISTS 'SUSPENDED'"
    )

    # Create email verification token table.
    op.create_table(
        "email_verification_tokens",

        sa.Column(
            "id",
            sa.Integer(),
            nullable=False
        ),

        sa.Column(
            "user_id",
            sa.Integer(),
            nullable=False
        ),

        sa.Column(
            "token_hash",
            sa.String(length=64),
            nullable=False
        ),

        sa.Column(
            "expires_at",
            sa.DateTime(timezone=True),
            nullable=False
        ),

        sa.Column(
            "used_at",
            sa.DateTime(timezone=True),
            nullable=True
        ),

        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False
        ),

        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
            ondelete="CASCADE"
        ),

        sa.PrimaryKeyConstraint("id")
    )

    op.create_index(
        "ix_email_verification_tokens_id",
        "email_verification_tokens",
        ["id"],
        unique=False
    )

    op.create_index(
        "ix_email_verification_tokens_token_hash",
        "email_verification_tokens",
        ["token_hash"],
        unique=True
    )

    op.create_index(
        "ix_email_verification_tokens_user_id",
        "email_verification_tokens",
        ["user_id"],
        unique=False
    )


def downgrade() -> None:

    op.drop_index(
        "ix_email_verification_tokens_user_id",
        table_name="email_verification_tokens"
    )

    op.drop_index(
        "ix_email_verification_tokens_token_hash",
        table_name="email_verification_tokens"
    )

    op.drop_index(
        "ix_email_verification_tokens_id",
        table_name="email_verification_tokens"
    )

    op.drop_table("email_verification_tokens")

    # PostgreSQL enum values are intentionally retained.
    # Removing enum values safely requires recreating the enum type.
