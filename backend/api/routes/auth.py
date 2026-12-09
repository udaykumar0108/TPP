"""Registration and credential checks for TPO/HR accounts."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from backend.api.dependencies import get_db
from backend.models import College, User
from backend.schemas import LoginRequest, RegistrationCreate, UserRead
from backend.security import hash_password, verify_password

router = APIRouter(prefix="/api/auth", tags=["authentication"])


@router.post(
    "/register", response_model=UserRead, status_code=status.HTTP_201_CREATED
)
def register(
    registration: RegistrationCreate, db: Session = Depends(get_db)
) -> User:
    college_id = None
    if registration.college is not None:
        college = College(**registration.college.model_dump())
        db.add(college)
        # Flush assigns the new college ID before the linked user is inserted.
        db.flush()
        college_id = college.id

    user = User(
        full_name=registration.full_name,
        email=str(registration.email).lower(),
        phone=registration.phone,
        password_hash=hash_password(registration.password),
        role=registration.role,
        college_id=college_id,
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409, detail="An account with this email already exists"
        ) from None
    db.refresh(user)
    return user


@router.post("/login", response_model=UserRead)
def login(
    credentials: LoginRequest, db: Session = Depends(get_db)
) -> User:
    user = (
        db.query(User)
        .filter(User.email == str(credentials.email).lower())
        .first()
    )
    if user is None or not verify_password(
        credentials.password, user.password_hash
    ):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    # This MVP returns the account only; it does not create an auth session/token.
    return user
