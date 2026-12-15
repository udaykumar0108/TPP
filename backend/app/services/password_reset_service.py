
import hashlib
import secrets

from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from fastapi import HTTPException, status

from app.models.user import User
from app.models.password_reset import PasswordResetToken
from app.models.refresh_token import RefreshToken

from app.core.config import settings

from app.core.security import hash_password

from app.services.email_service import send_email


def hash_reset_token(token: str) -> str:
    return hashlib.sha256(
        token.encode("utf-8")
    ).hexdigest()


def request_password_reset(
    db: Session,
    email: str
):

    email = email.strip().lower()

    user = db.query(User).filter(
        User.email == email
    ).first()

    # Generic response prevents email enumeration.
    generic_response = {
        "message": (
            "If an account exists with this email, "
            "a password reset link will be sent."
        )
    }

    if not user:
        return generic_response

    raw_token = secrets.token_urlsafe(32)
    token_hash = hash_reset_token(raw_token)

    now = datetime.now(timezone.utc)

    try:

        # Invalidate previous unused reset tokens.
        db.query(PasswordResetToken).filter(
            PasswordResetToken.user_id == user.id,
            PasswordResetToken.used_at.is_(None)
        ).update(
            {
                PasswordResetToken.used_at: now
            },
            synchronize_session=False
        )

        reset_record = PasswordResetToken(
            user_id=user.id,
            token_hash=token_hash,
            expires_at=now + timedelta(
                minutes=settings.PASSWORD_RESET_EXPIRE_MINUTES
            )
        )

        db.add(reset_record)
        db.commit()

        reset_link = (
            f"{settings.FRONTEND_URL}/reset-password"
            f"?token={raw_token}"
        )

        send_email(
            recipient_email=user.email,
            subject="TPP - Password Reset",
            body=(
                f"Hello {user.full_name},\n\n"
                "We received a request to reset your password.\n\n"
                "Use this link to reset your password:\n"
                f"{reset_link}\n\n"
                f"This link expires in "
                f"{settings.PASSWORD_RESET_EXPIRE_MINUTES} minutes.\n\n"
                "If you did not request this, ignore this email."
            )
        )

    except Exception:
        db.rollback()

        # Do not expose whether an email exists or delivery succeeded.
        return generic_response

    return generic_response


def reset_password(
    db: Session,
    token: str,
    new_password: str
):

    token_hash = hash_reset_token(token)

    reset_record = db.query(
        PasswordResetToken
    ).filter(
        PasswordResetToken.token_hash == token_hash
    ).with_for_update().first()

    if not reset_record:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired password reset link"
        )

    now = datetime.now(timezone.utc)

    expires_at = reset_record.expires_at

    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(
            tzinfo=timezone.utc
        )

    if (
        reset_record.used_at is not None
        or expires_at <= now
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired password reset link"
        )

    user = db.query(User).filter(
        User.id == reset_record.user_id
    ).first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired password reset link"
        )

    try:

        # 1. Update password.
        user.password_hash = hash_password(new_password)

        # 2. Invalidate all previously issued access tokens.
        user.token_version += 1

        # 3. Mark reset token as used.
        reset_record.used_at = now

        # 4. Revoke all active refresh tokens.
        db.query(RefreshToken).filter(
            RefreshToken.user_id == user.id,
            RefreshToken.revoked_at.is_(None)
        ).update(
            {
                RefreshToken.revoked_at: now
            },
            synchronize_session=False
        )

        # 5. Commit everything together.
        db.commit()

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to reset password. Please try again."
        )

    return {
        "message": (
            "Password reset successfully. "
            "Please log in again."
        )
    }
