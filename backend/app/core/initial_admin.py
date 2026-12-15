from sqlalchemy.orm import Session

from app.models.user import User, UserRole, AccountStatus
from app.core.security import hash_password
from app.core.config import settings


def create_initial_admin(db: Session):

    admin_email = settings.INITIAL_ADMIN_EMAIL.strip().lower()

    existing_admin = db.query(User).filter(
        User.email == admin_email
    ).first()

    if existing_admin:
        print("Initial Admin account already exists")
        return

    admin = User(
        full_name="Platform Admin",
        email=admin_email,
        password_hash=hash_password(settings.INITIAL_ADMIN_PASSWORD),
        role=UserRole.PLATFORM_ADMIN,
        account_status=AccountStatus.ACTIVE,
        email_verified=True,
        is_active=True
    )

    db.add(admin)
    db.commit()

    print("Initial Platform Admin created successfully")