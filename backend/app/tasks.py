from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session, joinedload

from app.database import SessionLocal
from app.models import Participation, ParticipationStatus
from app.services import notify


def send_deadline_reminders() -> None:
    db: Session = SessionLocal()
    try:
        now = datetime.now(timezone.utc)
        soon = now + timedelta(hours=24)
        records = (
            db.query(Participation)
            .options(joinedload(Participation.opportunity))
            .filter(
                Participation.deadline_reminder_sent.is_(False),
                Participation.status.in_(
                    [
                        ParticipationStatus.PENDING.value,
                        ParticipationStatus.REGISTERED.value,
                        ParticipationStatus.APPROVED.value,
                    ]
                ),
            )
            .all()
        )
        for participation in records:
            deadline = participation.opportunity.registration_deadline
            if deadline is None:
                continue
            if deadline.tzinfo is None:
                deadline = deadline.replace(tzinfo=timezone.utc)
            if now < deadline <= soon:
                notify(
                    db,
                    participation.student_id,
                    "Registration deadline approaching",
                    f"Registration for {participation.opportunity.title} closes within 24 hours.",
                    "DEADLINE_REMINDER",
                    "opportunity",
                    participation.opportunity_id,
                )
                participation.deadline_reminder_sent = True
        db.commit()
    finally:
        db.close()
