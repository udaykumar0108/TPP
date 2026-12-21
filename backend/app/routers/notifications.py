from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import Notification, NotificationPreference, User
from app.schemas import NotificationRead, Page
from app.services.notification import sync_user_notifications
from app.services.notification_stream import stream_notifications


router = APIRouter(prefix="/api/notifications", tags=["Module 24 - Notifications"])
router.add_api_websocket_route("/stream", stream_notifications)
Db = Annotated[Session, Depends(get_db)]
CurrentUser = Annotated[User, Depends(get_current_user)]


@router.get("", response_model=Page[NotificationRead])
def list_notifications(
    db: Db,
    user: CurrentUser,
    unread_only: bool = False,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
):
    query = db.query(Notification).filter(Notification.recipient_id == user.id)
    if unread_only:
        query = query.filter(Notification.read_at.is_(None))
    total = query.count()
    items = (
        query.order_by(Notification.created_at.desc(), Notification.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return {"items": items, "page": page, "page_size": page_size, "total": total}


@router.get("/unread-count")
def unread_count(db: Db, user: CurrentUser):
    count = (
        db.query(Notification)
        .filter(Notification.recipient_id == user.id, Notification.read_at.is_(None))
        .count()
    )
    return {"count": count}


@router.post("/sync")
def sync_notifications(db: Db, user: CurrentUser):
    db.info["inbox_sync"] = True
    sync_user_notifications(db, user)
    db.commit()
    return unread_count(db, user)


@router.patch("/{notification_id}/read", response_model=NotificationRead)
def mark_read(notification_id: int, db: Db, user: CurrentUser):
    notification = (
        db.query(Notification)
        .filter_by(id=notification_id, recipient_id=user.id)
        .first()
    )
    if notification is None:
        raise HTTPException(status_code=404, detail="Notification not found")
    if notification.read_at is None:
        notification.read_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(notification)
    return notification


@router.patch("/read-all")
def mark_all_read(db: Db, user: CurrentUser):
    updated = (
        db.query(Notification)
        .filter(Notification.recipient_id == user.id, Notification.read_at.is_(None))
        .update({Notification.read_at: datetime.now(timezone.utc)}, synchronize_session=False)
    )
    if updated:
        db.info["activity_changed"] = True
    db.commit()
    return {"updated": updated}


@router.get("/preferences")
def get_preferences(db: Db, user: CurrentUser):
    preferences = (
        db.query(NotificationPreference)
        .filter(NotificationPreference.user_id == user.id)
        .all()
    )
    saved = {item.notification_type: item.enabled for item in preferences}
    types = db.query(Notification.notification_type).filter_by(recipient_id=user.id).distinct().all()
    known_types = sorted({row[0] for row in types} | set(saved))
    return {"items": [{"notification_type": item, "enabled": saved.get(item, True)} for item in known_types]}


@router.patch("/preferences")
def update_preferences(payload: dict[str, bool], db: Db, user: CurrentUser):
    if len(payload) > 50 or any(not key or len(key) > 50 for key in payload):
        raise HTTPException(status_code=422, detail="Provide at most 50 valid notification types")
    for notification_type, enabled in payload.items():
        if not isinstance(enabled, bool):
            raise HTTPException(status_code=422, detail=f"Preference '{notification_type}' must be true or false")
        preference = (
            db.query(NotificationPreference)
            .filter_by(user_id=user.id, notification_type=notification_type)
            .first()
        )
        if preference is None:
            preference = NotificationPreference(
                user_id=user.id,
                notification_type=notification_type,
                enabled=enabled,
            )
            db.add(preference)
        else:
            preference.enabled = enabled
    db.commit()
    return get_preferences(db, user)
