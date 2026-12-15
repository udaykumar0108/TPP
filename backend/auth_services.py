import hashlib
import logging
import os
import secrets
import smtplib
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from threading import Lock
from collections import defaultdict, deque
from typing import Callable

from fastapi import HTTPException, Request, status
from sqlalchemy.orm import Session

from backend.models import (
    EmailVerificationToken,
    PasswordResetToken,
    PlatformSetting,
    RefreshToken,
)
from backend.security import create_access_token


logger = logging.getLogger(__name__)
_rate_lock = Lock()
_rate_events: dict[tuple[str, str], deque[float]] = defaultdict(deque)


def rate_limit(namespace: str, maximum: int, window_seconds: int = 60) -> Callable:
    """Apply a per-process, per-IP auth limit; shared production stores need Redis."""
    async def dependency(request: Request) -> None:
        address = request.client.host if request.client else "unknown"
        key = (namespace, address)
        now = datetime.now(timezone.utc).timestamp()
        with _rate_lock:
            events = _rate_events[key]
            while events and events[0] <= now - window_seconds:
                events.popleft()
            if len(events) >= maximum:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Too many requests. Please try again later.",
                    headers={"Retry-After": str(window_seconds)},
                )
            events.append(now)
    return dependency


def clear_rate_limits_for_tests() -> None:
    with _rate_lock:
        _rate_events.clear()


def get_platform_settings(db: Session) -> PlatformSetting:
    settings = db.query(PlatformSetting).filter(PlatformSetting.id == 1).first()
    if settings is None:
        settings = PlatformSetting(id=1)
        db.add(settings)
        db.flush()
    return settings


def token_digest(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def create_one_time_token(
    *,
    db: Session,
    model: type[EmailVerificationToken] | type[PasswordResetToken],
    user_id: int,
    lifetime_minutes: int,
) -> str:
    db.query(model).filter(
        model.user_id == user_id,
        model.used_at.is_(None),
    ).update(
        {model.used_at: datetime.now(timezone.utc)},
        synchronize_session=False,
    )
    raw_token = secrets.token_urlsafe(32)
    db.add(
        model(
            user_id=user_id,
            token_hash=token_digest(raw_token),
            expires_at=datetime.now(timezone.utc) + timedelta(minutes=lifetime_minutes),
        )
    )
    return raw_token


def issue_refresh_token(
    *, db: Session, user_id: int, lifetime_days: int
) -> str:
    raw_token = secrets.token_urlsafe(48)
    db.add(
        RefreshToken(
            user_id=user_id,
            token_hash=token_digest(raw_token),
            expires_at=datetime.now(timezone.utc) + timedelta(days=lifetime_days),
        )
    )
    return raw_token


def issue_access_token(user, lifetime_minutes: int) -> str:
    return create_access_token(
        user.id,
        expires_minutes=lifetime_minutes,
        role=user.role,
        token_version=user.token_version,
    )


def send_auth_email(recipient: str, subject: str, body: str) -> bool:
    host = os.getenv("SMTP_HOST", "").strip()
    username = os.getenv("SMTP_USER", "").strip()
    password = os.getenv("SMTP_PASSWORD", "")
    sender = os.getenv("SMTP_FROM_EMAIL", "").strip()
    if not all((host, username, password, sender)):
        logger.warning("Authentication email was not sent because SMTP is not configured.")
        return False

    message = EmailMessage()
    message["Subject"] = subject
    message["From"] = sender
    message["To"] = recipient
    message.set_content(body)
    try:
        with smtplib.SMTP(host, int(os.getenv("SMTP_PORT", "587")), timeout=20) as server:
            server.starttls()
            server.login(username, password)
            server.send_message(message)
    except (OSError, smtplib.SMTPException, ValueError):
        logger.exception("Authentication email delivery failed.")
        return False
    return True
