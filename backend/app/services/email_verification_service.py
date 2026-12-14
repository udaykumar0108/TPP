
import hashlib
import secrets
import os

from datetime import datetime, timedelta, timezone
from urllib.parse import quote

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import settings

from app.models.user import User, AccountStatus, UserRole
from app.models.email_verification import EmailVerificationToken
from app.models.platform_setting import PlatformSetting

from app.services.email_service import send_email


def get_platform_settings(db: Session):
    platform_settings = (
        db.query(PlatformSetting)
        .filter(PlatformSetting.id == 1)
        .first()
    )

    if not platform_settings:
        platform_settings = PlatformSetting(id=1)
        db.add(platform_settings)
        db.commit()
        db.refresh(platform_settings)

    return platform_settings


def hash_verification_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def create_email_verification(
    db: Session,
    user: User
):
    # Invalidate previous unused verification tokens.
    previous_tokens = db.query(
        EmailVerificationToken
    ).filter(
        EmailVerificationToken.user_id == user.id,
        EmailVerificationToken.used_at.is_(None)
    ).all()

    for old_token in previous_tokens:
        old_token.used_at = datetime.now(timezone.utc)

    # Generate a secure random token.
    raw_token = secrets.token_urlsafe(32)

    token_hash = hash_verification_token(raw_token)

    expires_in_minutes = settings.EMAIL_VERIFICATION_EXPIRE_MINUTES

    expires_at = datetime.now(timezone.utc) + timedelta(
        minutes=expires_in_minutes
    )

    verification_record = EmailVerificationToken(
        user_id=user.id,
        token_hash=token_hash,
        expires_at=expires_at
    )

    db.add(verification_record)
    db.commit()

    frontend_url = settings.FRONTEND_URL.rstrip("/")

    verification_link = (
        f"{frontend_url}"
        f"/verify-email?token={quote(raw_token)}"
    )

    email_body = f"""
Hello {user.full_name},

Thank you for registering with the Training and Placement Platform.

Please verify your email address using the link below:

{verification_link}

This verification link expires in
{expires_in_minutes} minutes.

If you did not create this account, please ignore this email.

Regards,
TPP Platform Team
"""

    send_email(
        recipient_email=user.email,
        subject="Verify Your TPP Account",
        body=email_body
    )

    return {
        "message": "Verification email sent successfully",
        "email": user.email
    }


def verify_email_token(
    db: Session,
    token: str
):
    if not token or len(token) > 256:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid verification token"
        )

    token_hash = hash_verification_token(token)

    verification_record = db.query(
        EmailVerificationToken
    ).filter(
        EmailVerificationToken.token_hash == token_hash
    ).with_for_update().first()

    if not verification_record:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid verification token"
        )

    if verification_record.used_at is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Verification token has already been used"
        )

    now = datetime.now(timezone.utc)

    expires_at = verification_record.expires_at

    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)

    if expires_at <= now:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Verification token has expired"
        )

    user = db.query(User).filter(
        User.id == verification_record.user_id
    ).with_for_update().first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User account not found"
        )

    if user.email_verified:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email address is already verified"
        )

    if user.account_status != AccountStatus.PENDING_EMAIL:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Account is not awaiting email verification"
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is inactive. Please contact support."
        )

    # Apply current Admin Settings.
    platform_settings = get_platform_settings(db)

    verification_record.used_at = now
    user.email_verified = True

    if user.role == UserRole.STUDENT:
        user.account_status = (
            AccountStatus.PENDING_VERIFICATION
            if platform_settings.require_student_approval
            else AccountStatus.ACTIVE
        )

    elif user.role in [UserRole.TPO, UserRole.HR]:
        user.account_status = (
            AccountStatus.PENDING_VERIFICATION
            if platform_settings.require_tpo_hr_approval
            else AccountStatus.ACTIVE
        )

    try:
        db.commit()
    except Exception:
        db.rollback()
        raise

    return {
        "message": "Email verified successfully",
        "email": user.email,
        "role": user.role.value,
        "account_status": user.account_status.value
    }


def resend_verification_email(
    db: Session,
    email: str
):
    email = email.strip().lower()

    user = db.query(User).filter(
        User.email == email
    ).first()

    generic_response = {
        "message": (
            "If the account requires verification, "
            "a verification email will be sent."
        )
    }

    if not user:
        return generic_response

    if user.email_verified:
        return generic_response

    if user.account_status != AccountStatus.PENDING_EMAIL:
        return generic_response

    try:
        create_email_verification(
            db=db,
            user=user
        )
    except Exception as exc:
        db.rollback()
        print(f"Verification resend failed for {user.email}: {exc}")

    return generic_response
