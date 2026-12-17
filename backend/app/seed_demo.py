from datetime import datetime, timedelta, timezone

import jwt

from app.config import get_settings
from app.database import Base, SessionLocal, engine
from app.models import Opportunity, OpportunityType, Role, User
from app.core.security import hash_password


def main() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        demo_users = [
            ("student@example.test", Role.STUDENT.value, False),
            ("provider@example.test", Role.PROVIDER.value, True),
            ("admin@example.test", Role.ADMIN.value, False),
        ]
        for email, role, provider_approved in demo_users:
            user = db.query(User).filter_by(email=email).first()
            if user is None:
                user = User(
                    email=email,
                    full_name=email.split("@")[0].title(),
                    password_hash=hash_password("Demo123!"),
                    role=role,
                    provider_approved=provider_approved,
                    account_status="ACTIVE",
                    email_verified=True,
                )
                db.add(user)
            else:
                user.full_name = email.split("@")[0].title()
                user.password_hash = hash_password("Demo123!")
                user.account_status = "ACTIVE"
                user.email_verified = True
                if provider_approved:
                    user.provider_approved = True
        db.commit()
        provider = db.query(User).filter_by(email="provider@example.test").one()
        examples = [
            ("TPP sample industry workshop", OpportunityType.EVENT.value, True),
            ("TPP sample data internship", OpportunityType.INTERNSHIP.value, False),
        ]
        for title, opportunity_type, requires_approval in examples:
            if db.query(Opportunity.id).filter_by(provider_id=provider.id, title=title).first() is None:
                db.add(
                    Opportunity(
                        provider_id=provider.id,
                        opportunity_type=opportunity_type,
                        title=title,
                        description="A sample opportunity for local testing. Replace this with your program details.",
                        category="Career development",
                        location="Online",
                        tags=["career", "student"],
                        starts_at=datetime.now(timezone.utc) + timedelta(days=14),
                        registration_deadline=datetime.now(timezone.utc) + timedelta(days=7),
                        requires_approval=requires_approval,
                        is_published=True,
                    )
                )
        db.commit()
        settings = get_settings()
        for email, _, _ in demo_users:
            user = db.query(User).filter_by(email=email).one()
            token = jwt.encode({"sub": str(user.id)}, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)
            print(f"{email}: {token}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
