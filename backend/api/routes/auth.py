"""Authentication, registration, account recovery, and token sessions."""

import hmac
import logging
import os
import re
from datetime import datetime, timedelta, timezone
from urllib.parse import quote

import jwt
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from backend.api.college_identity import ensure_unique_college_identity
from backend.api.dependencies import get_current_user, get_db
from backend.auth_services import (
    create_one_time_token,
    get_platform_settings,
    issue_access_token,
    issue_refresh_token,
    rate_limit,
    send_auth_email,
    token_digest,
)
from backend.models import (
    College,
    Company,
    EmailVerificationToken,
    PasswordResetToken,
    RefreshToken,
    Student,
    User,
)
from backend.schemas import (
    EmailRequest,
    EmailTokenRequest,
    LoginRequest,
    LogoutRequest,
    PasswordResetRequest,
    RefreshRequest,
    RegistrationCreate,
    TokenResponse,
    UserRead,
)
from backend.security import hash_password, verify_password


logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/auth", tags=["authentication"])


def _validate_tpo_registration_key(candidate: str | None) -> None:
    expected = os.getenv("TPO_REGISTRATION_KEY", "")
    if len(expected.encode("utf-8")) < 32 or candidate is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="TPO registration is not configured",
        )
    if not hmac.compare_digest(candidate, expected):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid TPO registration key",
        )


def _account_access_error(user: User, settings) -> str | None:
    if not user.is_active:
        return "Your account is inactive. Please contact support."
    if user.account_status == "PendingEmail":
        return "Please verify your email address before logging in."
    if user.account_status == "PendingVerification":
        return "Your account is waiting for administrator approval."
    if user.account_status == "Rejected":
        return "Your account registration was rejected. Please contact support."
    if user.account_status == "Disabled":
        return "Your account has been disabled. Please contact support."
    if user.account_status == "Suspended":
        return "Your account has been suspended. Please contact support."
    if user.account_status != "Active":
        return "Your account is not active. Please contact support."
    if settings.require_email_verification and user.email_verification_status != "Verified":
        return "Please verify your email address before logging in."
    if user.role == "HR" and user.company_id is not None:
        company = user.company
        if company is None or company.status != "Verified":
            return "Your company is awaiting administrator verification."
    if user.role == "Provider":
        provider = user.provider
        if provider is None or provider.status == "DISABLED":
            return "Your provider account has been disabled. Please contact support."
    if user.role == "Student":
        return None
    return None


def _create_token_response(user: User, db: Session, settings) -> TokenResponse:
    access_expiry = settings.access_token_expiry_minutes
    refresh_expiry = settings.refresh_token_expiry_days
    refresh_token = issue_refresh_token(
        db=db, user_id=user.id, lifetime_days=refresh_expiry
    )
    return TokenResponse(
        access_token=issue_access_token(user, access_expiry),
        refresh_token=refresh_token,
        expires_in=int(timedelta(minutes=access_expiry).total_seconds()),
        user=user,
    )


def _has_active_student_roster_record(db: Session, user: User) -> bool:
    if user.role != "Student":
        return True
    return (
        db.query(Student.id)
        .filter(
            func.lower(Student.email) == user.email.lower(),
            Student.status == "Active",
        )
        .first()
        is not None
    )


def _email_link(path: str, raw_token: str) -> str:
    frontend = os.getenv("FRONTEND_URL", "http://localhost:5173").rstrip("/")
    return f"{frontend}{path}?token={quote(raw_token)}"


@router.post(
    "/register",
    response_model=UserRead,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit("register", 20))],
)
def register(registration: RegistrationCreate, db: Session = Depends(get_db)) -> User:
    settings = get_platform_settings(db)
    registration_enabled = {
        "TPO": settings.tpo_registration_enabled,
        "HR": settings.hr_registration_enabled,
        "Student": settings.student_registration_enabled,
    }
    if not registration_enabled[registration.role]:
        raise HTTPException(status_code=403, detail="Registration is currently disabled")
    if len(registration.password) < settings.minimum_password_length:
        raise HTTPException(
            status_code=422,
            detail=f"Password must contain at least {settings.minimum_password_length} characters",
        )

    normalized_email = str(registration.email).strip().lower()
    if db.query(User.id).filter(func.lower(User.email) == normalized_email).first():
        raise HTTPException(status_code=409, detail="An account with this email already exists")

    college_id: int | None = None
    company_id: int | None = None
    college: College | None = None
    company: Company | None = None
    student: Student | None = None

    if registration.role == "TPO":
        _validate_tpo_registration_key(registration.registration_key)
        if registration.college is None:
            raise HTTPException(status_code=422, detail="TPO registration requires college information")
        ensure_unique_college_identity(db, registration.college)
        college = College(
            **registration.college.model_dump(),
            organization_verification_status="Pending",
            identity_review_required=True,
        )
        db.add(college)
        db.flush()
        college_id = college.id
    elif registration.role == "HR":
        if registration.company is None:
            raise HTTPException(status_code=422, detail="HR registration requires company information")
        company_data = registration.company
        normalized_name = " ".join(company_data.company_name.split()).casefold()
        normalized_website = company_data.website.rstrip("/").casefold()
        company = (
            db.query(Company)
            .filter(
                func.lower(Company.company_name) == normalized_name,
                func.lower(Company.website) == normalized_website,
            )
            .first()
        )
        if company is None:
            company = Company(
                company_name=company_data.company_name.strip(),
                website=company_data.website.strip().rstrip("/"),
                industry=company_data.industry.strip(),
                recruitment_email=str(company_data.recruitment_email).lower(),
                company_size=company_data.company_size,
                headquarters=company_data.headquarters.strip(),
                country=company_data.country.strip(),
                status="Pending",
            )
            db.add(company)
            db.flush()
        company_id = company.id
    else:
        student = (
            db.query(Student)
            .filter(func.lower(Student.email) == normalized_email)
            .first()
        )
        supplied_phone = re.sub(r"\D", "", registration.phone)
        roster_phone = re.sub(r"\D", "", student.phone) if student else ""
        if (
            student is None
            or student.full_name.casefold() != registration.full_name.casefold()
            or supplied_phone != roster_phone
            or student.status != "Active"
        ):
            raise HTTPException(
                status_code=403,
                detail="Registration details must match an active student roster record",
            )
        college_id = student.college_id

    email_required = settings.require_email_verification
    account_status = "PendingEmail" if email_required else "Active"
    if (
        registration.role == "TPO"
        and settings.require_tpo_hr_approval
        and not email_required
    ):
        account_status = "PendingVerification"
    if (
        registration.role == "HR"
        and company is not None
        and company.status != "Verified"
        and not email_required
    ):
        account_status = "PendingVerification"
    if registration.role == "Student" and settings.require_student_approval and not email_required:
        account_status = "PendingVerification"

    user = User(
        full_name=registration.full_name,
        email=normalized_email,
        phone=registration.phone,
        password_hash=hash_password(registration.password),
        role=registration.role,
        designation=registration.designation,
        college_id=college_id,
        company_id=company_id,
        account_status=account_status,
        is_active=True,
        email_verification_status="Pending" if email_required else "Verified",
    )
    if college is not None:
        user.college = college
    if company is not None:
        user.company = company
    db.add(user)
    raw_verification_token: str | None = None
    if email_required:
        db.flush()
        raw_verification_token = create_one_time_token(
            db=db,
            model=EmailVerificationToken,
            user_id=user.id,
            lifetime_minutes=int(os.getenv("EMAIL_VERIFICATION_EXPIRE_MINUTES", "30")),
        )
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Registration conflicts with an existing account or organization") from None
    db.refresh(user)
    if raw_verification_token:
        sent = send_auth_email(
            user.email,
            "Verify your TPP account",
            f"Use this link to verify your email: {_email_link('/verify-email', raw_verification_token)}",
        )
        if not sent:
            logger.warning("Email verification is pending but SMTP delivery is unavailable.")
    return user


def _issue_token(email: str, password: str, db: Session) -> TokenResponse:
    user = db.query(User).filter(func.lower(User.email) == email.strip().lower()).first()
    if user is None or not verify_password(password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    settings = get_platform_settings(db)
    account_error = _account_access_error(user, settings)
    limited_company_upload = (
        user.role == "HR"
        and user.is_active
        and user.account_status == "PendingVerification"
        and user.email_verification_status == "Verified"
        and user.company is not None
        and user.company.status in {"Pending", "Corrections Required"}
    )
    if account_error and not limited_company_upload:
        raise HTTPException(status_code=403, detail=account_error)
    if not _has_active_student_roster_record(db, user):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    token = _create_token_response(user, db, settings)
    db.commit()
    return token


@router.post(
    "/login",
    response_model=TokenResponse,
    dependencies=[Depends(rate_limit("login", 10))],
)
def login(credentials: LoginRequest, db: Session = Depends(get_db)) -> TokenResponse:
    return _issue_token(str(credentials.email), credentials.password, db)


@router.post(
    "/token",
    response_model=TokenResponse,
    dependencies=[Depends(rate_limit("login", 10))],
)
def oauth2_token(
    credentials: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
) -> TokenResponse:
    return _issue_token(credentials.username, credentials.password, db)


@router.post("/refresh", response_model=TokenResponse)
def refresh_token(data: RefreshRequest, db: Session = Depends(get_db)) -> TokenResponse:
    record = (
        db.query(RefreshToken)
        .filter(RefreshToken.token_hash == token_digest(data.refresh_token))
        .with_for_update()
        .first()
    )
    now = datetime.now(timezone.utc)
    if record is None:
        raise HTTPException(status_code=401, detail="Invalid refresh token")
    expires_at = record.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if record.revoked_at is not None:
        db.query(RefreshToken).filter(
            RefreshToken.user_id == record.user_id,
            RefreshToken.revoked_at.is_(None),
        ).update({RefreshToken.revoked_at: now}, synchronize_session=False)
        user = db.query(User).filter(User.id == record.user_id).first()
        if user is not None:
            user.token_version += 1
        db.commit()
        raise HTTPException(status_code=401, detail="Refresh token was already used")
    if expires_at <= now:
        record.revoked_at = now
        db.commit()
        raise HTTPException(status_code=401, detail="Refresh token has expired")
    user = db.query(User).filter(User.id == record.user_id).first()
    if user is None:
        raise HTTPException(status_code=401, detail="Invalid refresh token")
    settings = get_platform_settings(db)
    if _account_access_error(user, settings):
        raise HTTPException(status_code=401, detail="Account is not active")
    if not _has_active_student_roster_record(db, user):
        raise HTTPException(status_code=401, detail="Account is not active")
    record.revoked_at = now
    response = _create_token_response(user, db, settings)
    db.commit()
    return response


@router.post("/logout")
def logout(
    data: LogoutRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> dict[str, str]:
    now = datetime.now(timezone.utc)
    if data.refresh_token:
        record = (
            db.query(RefreshToken)
            .filter(
                RefreshToken.user_id == user.id,
                RefreshToken.token_hash == token_digest(data.refresh_token),
                RefreshToken.revoked_at.is_(None),
            )
            .first()
        )
        if record:
            record.revoked_at = now
    db.query(RefreshToken).filter(
        RefreshToken.user_id == user.id,
        RefreshToken.revoked_at.is_(None),
    ).update({RefreshToken.revoked_at: now}, synchronize_session=False)
    user.token_version += 1
    db.commit()
    return {"message": "Logged out successfully"}


@router.post(
    "/verify-email",
    dependencies=[Depends(rate_limit("verify-email", 10))],
)
def verify_email(data: EmailTokenRequest, db: Session = Depends(get_db)) -> dict[str, str]:
    token = (
        db.query(EmailVerificationToken)
        .filter(EmailVerificationToken.token_hash == token_digest(data.token))
        .with_for_update()
        .first()
    )
    now = datetime.now(timezone.utc)
    if token is None or token.used_at is not None:
        raise HTTPException(status_code=400, detail="Invalid or already-used verification token")
    expires_at = token.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at <= now:
        raise HTTPException(status_code=400, detail="Verification token has expired")
    user = db.query(User).filter(User.id == token.user_id).with_for_update().first()
    if user is None or not user.is_active or user.email_verification_status == "Verified":
        raise HTTPException(status_code=400, detail="Verification token is no longer valid")
    settings = get_platform_settings(db)
    token.used_at = now
    user.email_verification_status = "Verified"
    user.account_status = "Active"
    if (
        user.role == "TPO"
        and settings.require_tpo_hr_approval
        and (user.college is None or user.college.organization_verification_status != "Verified")
    ):
        user.account_status = "PendingVerification"
    elif user.role == "HR" and (user.company is None or user.company.status != "Verified"):
        user.account_status = "PendingVerification"
    elif user.role == "Student" and settings.require_student_approval:
        user.account_status = "PendingVerification"
    db.commit()
    return {"message": "Email verified successfully"}


@router.post(
    "/resend-verification",
    dependencies=[Depends(rate_limit("resend-verification", 5))],
)
def resend_verification(data: EmailRequest, db: Session = Depends(get_db)) -> dict[str, str]:
    generic = "If the account requires verification, a message will be sent when email delivery is configured."
    user = db.query(User).filter(func.lower(User.email) == str(data.email).lower()).first()
    settings = get_platform_settings(db)
    if user and user.is_active and user.account_status == "PendingEmail" and settings.require_email_verification:
        token = create_one_time_token(
            db=db,
            model=EmailVerificationToken,
            user_id=user.id,
            lifetime_minutes=int(os.getenv("EMAIL_VERIFICATION_EXPIRE_MINUTES", "30")),
        )
        db.commit()
        send_auth_email(
            user.email,
            "Verify your TPP account",
            f"Use this link to verify your email: {_email_link('/verify-email', token)}",
        )
    return {"message": generic}


@router.post(
    "/forgot-password",
    dependencies=[Depends(rate_limit("forgot-password", 5))],
)
def forgot_password(data: EmailRequest, db: Session = Depends(get_db)) -> dict[str, str]:
    generic = "If an account exists, password reset instructions will be sent if email delivery is configured."
    user = db.query(User).filter(func.lower(User.email) == str(data.email).lower()).first()
    if user and user.is_active:
        token = create_one_time_token(
            db=db,
            model=PasswordResetToken,
            user_id=user.id,
            lifetime_minutes=int(os.getenv("PASSWORD_RESET_EXPIRE_MINUTES", "30")),
        )
        db.commit()
        send_auth_email(
            user.email,
            "Reset your TPP password",
            f"Use this link to reset your password: {_email_link('/reset-password', token)}",
        )
    return {"message": generic}


@router.post(
    "/reset-password",
    dependencies=[Depends(rate_limit("reset-password", 5))],
)
def reset_password(data: PasswordResetRequest, db: Session = Depends(get_db)) -> dict[str, str]:
    token = (
        db.query(PasswordResetToken)
        .filter(PasswordResetToken.token_hash == token_digest(data.token))
        .with_for_update()
        .first()
    )
    now = datetime.now(timezone.utc)
    if token is None or token.used_at is not None:
        raise HTTPException(status_code=400, detail="Invalid or expired password reset token")
    expires_at = token.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at <= now:
        raise HTTPException(status_code=400, detail="Invalid or expired password reset token")
    user = db.query(User).filter(User.id == token.user_id).with_for_update().first()
    if user is None:
        raise HTTPException(status_code=400, detail="Invalid or expired password reset token")
    settings = get_platform_settings(db)
    if len(data.new_password) < settings.minimum_password_length:
        raise HTTPException(
            status_code=422,
            detail=f"Password must contain at least {settings.minimum_password_length} characters",
        )
    token.used_at = now
    user.password_hash = hash_password(data.new_password)
    user.token_version += 1
    db.query(RefreshToken).filter(
        RefreshToken.user_id == user.id,
        RefreshToken.revoked_at.is_(None),
    ).update({RefreshToken.revoked_at: now}, synchronize_session=False)
    db.commit()
    return {"message": "Password reset successfully. Please sign in again."}


@router.get("/me", response_model=UserRead)
def get_my_account(user: User = Depends(get_current_user)) -> User:
    return user
