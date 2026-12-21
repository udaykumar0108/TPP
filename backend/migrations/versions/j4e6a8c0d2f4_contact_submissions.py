"""Store public contact form submissions."""

from alembic import op
import sqlalchemy as sa


revision = "j4e6a8c0d2f4"
down_revision = "i3d5f7b9e1a3"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "contact_submissions",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("role", sa.String(16), nullable=False),
        sa.Column("name", sa.String(201), nullable=False),
        sa.Column("email", sa.String(254), nullable=False),
        sa.Column("phone", sa.String(40)),
        sa.Column("details", sa.JSON(), nullable=False),
        sa.Column("message", sa.Text()),
    )


def downgrade() -> None:
    op.drop_table("contact_submissions")

