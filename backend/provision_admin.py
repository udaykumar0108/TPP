"""Provision the first Platform Admin using explicit environment variables."""

import os

from pydantic import EmailStr, TypeAdapter, ValidationError
from sqlalchemy.exc import IntegrityError

from backend.database import SessionLocal
from backend.models import User
from backend.security import hash_password


def main() -> None:
    email_value = os.getenv("INITIAL_ADMIN_EMAIL", "").strip()
    full_name = os.getenv("INITIAL_ADMIN_NAME", "").strip()
    phone = os.getenv("INITIAL_ADMIN_PHONE", "").strip()
    password = os.getenv("INITIAL_ADMIN_PASSWORD", "")
    try:
        email = str(TypeAdapter(EmailStr).validate_python(email_value)).lower()
    except ValidationError:
        raise SystemExit("INITIAL_ADMIN_EMAIL must be a valid email address.")
    if not full_name or len(full_name) > 150:
        raise SystemExit("INITIAL_ADMIN_NAME must contain 1-150 characters.")
    if not phone or len(phone) > 30:
        raise SystemExit("INITIAL_ADMIN_PHONE must contain 1-30 characters.")
    if len(password) < 12 or len(password) > 128:
        raise SystemExit("INITIAL_ADMIN_PASSWORD must contain 12-128 characters.")

    with SessionLocal() as db:
        if db.query(User.id).filter(User.role == "PlatformAdmin").first():
            raise SystemExit("A Platform Admin already exists; provisioning was refused.")
        if db.query(User.id).filter(User.email.ilike(email)).first():
            raise SystemExit("An account already uses INITIAL_ADMIN_EMAIL.")
        db.add(
            User(
                full_name=full_name,
                email=email,
                phone=phone,
                password_hash=hash_password(password),
                role="PlatformAdmin",
                account_status="Active",
                is_active=True,
                email_verification_status="Verified",
            )
        )
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            raise SystemExit("Admin provisioning conflicted with an existing account.") from None
    print("Initial Platform Admin provisioned.")


if __name__ == "__main__":
    main()
