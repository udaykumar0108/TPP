"""Add student resumes, event registrations, notifications, and participations.

Revision ID: d1e9c7b4a2f0
Revises: b6c4e82a1d70
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "d1e9c7b4a2f0"
down_revision: Union[str, Sequence[str], None] = "b6c4e82a1d70"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("students", sa.Column("resume_storage_key", sa.String(length=80), nullable=True))
    op.add_column("students", sa.Column("resume_file_name", sa.String(length=255), nullable=True))
    op.add_column("students", sa.Column("resume_content_type", sa.String(length=100), nullable=True))
    op.add_column("students", sa.Column("resume_size_bytes", sa.Integer(), nullable=True))

    op.add_column("events", sa.Column("category", sa.String(length=50), nullable=True))
    op.add_column("events", sa.Column("mode", sa.String(length=20), nullable=True))
    op.add_column("events", sa.Column("meeting_link", sa.String(length=2048), nullable=True))
    op.add_column("events", sa.Column("registration_deadline", sa.Date(), nullable=True))
    op.add_column("events", sa.Column("seat_limit", sa.Integer(), nullable=True))
    op.add_column("events", sa.Column("eligibility", sa.Text(), nullable=True))
    op.add_column("events", sa.Column("organizer", sa.String(length=150), nullable=True))

    op.create_table(
        "notifications",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("recipient_user_id", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("notification_type", sa.String(length=50), nullable=False),
        sa.Column("linked_type", sa.String(length=50), nullable=True),
        sa.Column("linked_id", sa.Integer(), nullable=True),
        sa.Column("is_read", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["recipient_user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_notifications_id", "notifications", ["id"])
    op.create_index("ix_notifications_recipient_user_id", "notifications", ["recipient_user_id"])

    op.create_table(
        "event_registrations",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("event_id", sa.Integer(), nullable=False),
        sa.Column("student_id", sa.Integer(), nullable=False),
        sa.Column("status", sa.String(length=30), server_default="Registered", nullable=False),
        sa.Column("attended", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("registered_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["event_id"], ["events.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["student_id"], ["students.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("event_id", "student_id", name="uq_event_registration_event_student"),
    )
    op.create_index("ix_event_registrations_id", "event_registrations", ["id"])
    op.create_index("ix_event_registrations_event_id", "event_registrations", ["event_id"])
    op.create_index("ix_event_registrations_student_id", "event_registrations", ["student_id"])

    op.create_table(
        "participations",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("student_id", sa.Integer(), nullable=False),
        sa.Column("opportunity_type", sa.String(length=50), nullable=False),
        sa.Column("opportunity_id", sa.Integer(), nullable=False),
        sa.Column("status", sa.String(length=30), server_default="Registered", nullable=False),
        sa.Column("attended", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("registered_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("certificate_reference", sa.String(length=255), nullable=True),
        sa.ForeignKeyConstraint(["student_id"], ["students.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "student_id",
            "opportunity_type",
            "opportunity_id",
            name="uq_participation_student_opportunity",
        ),
    )
    op.create_index("ix_participations_id", "participations", ["id"])
    op.create_index("ix_participations_student_id", "participations", ["student_id"])


def downgrade() -> None:
    op.drop_index("ix_participations_student_id", table_name="participations")
    op.drop_index("ix_participations_id", table_name="participations")
    op.drop_table("participations")
    op.drop_index("ix_event_registrations_student_id", table_name="event_registrations")
    op.drop_index("ix_event_registrations_event_id", table_name="event_registrations")
    op.drop_index("ix_event_registrations_id", table_name="event_registrations")
    op.drop_table("event_registrations")
    op.drop_index("ix_notifications_recipient_user_id", table_name="notifications")
    op.drop_index("ix_notifications_id", table_name="notifications")
    op.drop_table("notifications")
    op.drop_column("events", "organizer")
    op.drop_column("events", "eligibility")
    op.drop_column("events", "seat_limit")
    op.drop_column("events", "registration_deadline")
    op.drop_column("events", "meeting_link")
    op.drop_column("events", "mode")
    op.drop_column("events", "category")
    op.drop_column("students", "resume_size_bytes")
    op.drop_column("students", "resume_content_type")
    op.drop_column("students", "resume_file_name")
    op.drop_column("students", "resume_storage_key")
