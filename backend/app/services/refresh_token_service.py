
import hashlib
import secrets

from datetime import datetime, timedelta, timezone

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.user import User, AccountStatus
from app.models.refresh_token import RefreshToken
from app.models.platform_setting import PlatformSetting
from app.core.security import create_access_token


def hash_refresh_token(token: str) -> str:
    return hashlib.sha256(
        token.encode("utf-8")
    ).hexdigest()


def get_platform_settings(db: Session):
    platform_settings = db.query(
        PlatformSetting
    ).filter(
        PlatformSetting.id == 1
    ).first()

    if not platform_settings:
        platform_settings = PlatformSetting(id=1)
        db.add(platform_settings)
        db.commit()
        db.refresh(platform_settings)

    return platform_settings


def generate_token_pair(db: Session, user: User):
    """Generate and store a new access and refresh token pair."""

    platform_settings = get_platform_settings(db)

    raw_refresh_token = secrets.token_urlsafe(48)

    refresh_record = RefreshToken(
        user_id=user.id,
        token_hash=hash_refresh_token(raw_refresh_token),
        expires_at=datetime.now(timezone.utc) + timedelta(
            days=platform_settings.refresh_token_expiry_days
        )
    )

    access_token = create_access_token(
        user.id,
        user.role.value,
        user.token_version
    )

    db.add(refresh_record)
    db.commit()

    return {
        "access_token": access_token,
        "refresh_token": raw_refresh_token,
        "token_type": "bearer",
        "user_id": user.id,
        "role": user.role
    }


def refresh_token_pair(db: Session, raw_token: str):
    """Validate the old refresh token and rotate it."""

    token_hash = hash_refresh_token(raw_token)

    record = db.query(RefreshToken).filter(
        RefreshToken.token_hash == token_hash
    ).with_for_update().first()

    if not record:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token"
        )

    now = datetime.now(timezone.utc)
    expires_at = record.expires_at

    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)

    if record.revoked_at is not None or expires_at <= now:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token is expired or revoked"
        )

    user = db.query(User).filter(
        User.id == record.user_id
    ).first()

    if (
        not user
        or not user.is_active
        or user.account_status != AccountStatus.ACTIVE
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Account is inactive"
        )

    try:
        platform_settings = get_platform_settings(db)

        # Revoke the old token before issuing a replacement.
        record.revoked_at = now

        raw_new_token = secrets.token_urlsafe(48)

        new_record = RefreshToken(
            user_id=user.id,
            token_hash=hash_refresh_token(raw_new_token),
            expires_at=now + timedelta(
                days=platform_settings.refresh_token_expiry_days
            )
        )

        access_token = create_access_token(
            user.id,
            user.role.value,
            user.token_version
        )

        db.add(new_record)
        db.commit()

    except Exception:
        db.rollback()
        raise

    return {
        "access_token": access_token,
        "refresh_token": raw_new_token,
        "token_type": "bearer",
        "user_id": user.id,
        "role": user.role
    }


def revoke_refresh_token(
    db: Session,
    user_id: int,
    raw_token: str
):
    """Revoke the supplied refresh token for the logged-in user."""

    token_hash = hash_refresh_token(raw_token)

    record = db.query(RefreshToken).filter(
        RefreshToken.token_hash == token_hash,
        RefreshToken.user_id == user_id
    ).first()

    if record and record.revoked_at is None:
        record.revoked_at = datetime.now(timezone.utc)
        db.commit()

    return {
        "message": "Logged out successfully"
    }
