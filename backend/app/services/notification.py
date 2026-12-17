from sqlalchemy.orm import Session

from app.models import Notification, NotificationPreference, User


def notify(
    db: Session,
    recipient_id: int,
    title: str,
    message: str,
    notification_type: str,
    link_type: str | None = None,
    link_id: int | None = None,
) -> None:
    preference = (
        db.query(NotificationPreference.enabled)
        .filter_by(user_id=recipient_id, notification_type=notification_type)
        .first()
    )
    if preference is not None and not preference[0]:
        return
    db.add(
        Notification(
            recipient_id=recipient_id,
            title=title,
            message=message,
            notification_type=notification_type,
            link_type=link_type,
            link_id=link_id,
        )
    )


def notify_students(
    db: Session,
    title: str,
    message: str,
    notification_type: str,
    link_id: int,
) -> None:
    for (student_id,) in db.query(User.id).filter(
        User.role == "STUDENT",
        User.is_active.is_(True),
    ).all():
        notify(
            db,
            student_id,
            title,
            message,
            notification_type,
            "opportunity",
            link_id,
        )
