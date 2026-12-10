from getpass import getpass

from app.database import SessionLocal
from app.models.company import Company
from app.models.user import User
from app.core.security import hash_password

db = SessionLocal()

try:
    full_name = input("Enter HR full name: ").strip()
    email = input("Enter HR email: ").strip().lower()
    password = getpass("Create HR password: ")
    confirm_password = getpass("Confirm HR password: ")

    if not full_name or not email or not password:
        raise ValueError("All fields are required.")

    if password != confirm_password:
        raise ValueError("Passwords do not match.")

    if len(password) < 8:
        raise ValueError("Password must contain at least 8 characters.")

    existing_user = db.query(User).filter(User.email == email).first()

    if existing_user:
        raise ValueError("This email is already registered.")

    hr_user = User(
        full_name=full_name,
        email=email,
        hashed_password=hash_password(password),
        role="HR",
        company_id=None,
        is_active=True
    )

    db.add(hr_user)
    db.commit()

    print("HR test account created successfully!")

except Exception as error:
    db.rollback()
    print("Error:", error)

finally:
    db.close()