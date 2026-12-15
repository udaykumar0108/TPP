from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy.orm import Session

from backend.api.dependencies import get_db, get_current_user
from backend.models import Notification, User


router = APIRouter(prefix="/api/notifications", tags=["notifications"])


def create_notification(
    db: Session,
    *,
    recipient_user_id: int,
    title: str,
    message: str,
    notification_type: str,
    linked_type: str | None = None,
    linked_id: int | None = None,
) -> Notification:
    record = Notification(
        recipient_user_id=recipient_user_id,
        title=title,
        message=message,
        notification_type=notification_type,
        linked_type=linked_type,
        linked_id=linked_id,
    )
    db.add(record)
    db.flush()
    return record


@router.get("")
def list_notifications(
    response: Response,
    unread_only: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[dict[str, object]]:
    query = db.query(Notification).filter(Notification.recipient_user_id == user.id)
    if unread_only:
        query = query.filter(Notification.is_read.is_(False))
    total = query.count()
    response.headers["X-Total-Count"] = str(total)
    response.headers["X-Page"] = str(page)
    response.headers["X-Page-Size"] = str(page_size)
    records = query.order_by(Notification.created_at.desc(), Notification.id.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return [
        {
            "id": record.id,
            "title": record.title,
            "message": record.message,
            "type": record.notification_type,
            "linkedType": record.linked_type,
            "linkedId": record.linked_id,
            "isRead": record.is_read,
            "createdAt": record.created_at,
        }
        for record in records
    ]


@router.get("/unread-count")
def unread_count(db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> dict[str, int]:
    count = db.query(Notification).filter(
        Notification.recipient_user_id == user.id,
        Notification.is_read.is_(False),
    ).count()
    return {"count": count}


@router.patch("/{notification_id}/read")
def mark_read(notification_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> dict[str, object]:
    notification = db.query(Notification).filter(
        Notification.id == notification_id,
        Notification.recipient_user_id == user.id,
    ).first()
    if notification is None:
        raise HTTPException(status_code=404, detail="Notification not found")
    notification.is_read = True
    db.commit()
    return {"success": True, "id": notification.id}


@router.patch("/read-all")
def mark_all_read(db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> dict[str, object]:
    count = db.query(Notification).filter(
        Notification.recipient_user_id == user.id,
        Notification.is_read.is_(False),
    ).update({Notification.is_read: True}, synchronize_session=False)
    db.commit()
    return {"success": True, "updated": count}
