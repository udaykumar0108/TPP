from collections.abc import Callable, Generator

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from backend.database import SessionLocal
from backend.models import Student, User
from backend.security import decode_access_token_claims

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/token")


def get_db() -> Generator[Session, None, None]:
    """Yield one SQLAlchemy session per request and always close it afterward."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_current_user(
    token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)
) -> User:
    unauthorized = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired authentication token",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        claims = decode_access_token_claims(token)
        user_id = int(str(claims["sub"]))
    except (jwt.InvalidTokenError, RuntimeError):
        raise unauthorized from None

    user = db.query(User).filter(User.id == user_id).first()
    correction_access = (
        user is not None
        and user.role == "TPO"
        and user.account_status == "PendingVerification"
        and user.college is not None
        and user.college.organization_verification_status == "Corrections Required"
    )
    if (
        user is None
        or not user.is_active
        or (user.account_status != "Active" and not correction_access)
        or user.token_version != claims.get("token_version", 0)
    ):
        raise unauthorized
    if user.role == "Provider" and (
        user.provider is None or user.provider.status == "DISABLED"
    ):
        raise unauthorized
    if user.role == "Student":
        student = (
            db.query(Student)
            .filter(Student.email.ilike(user.email))
            .first()
        )
        if student is None or student.status != "Active":
            raise unauthorized
    return user


def require_roles(*roles: str) -> Callable[..., User]:
    def role_dependency(user: User = Depends(get_current_user)) -> User:
        if user.role not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to access this resource",
            )
        return user

    return role_dependency


def get_company_verification_uploader(
    token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)
) -> User:
    """Allow pending HR accounts to upload only their own company's review document."""
    unauthorized = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired authentication token",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        claims = decode_access_token_claims(token)
        user_id = int(str(claims["sub"]))
    except (jwt.InvalidTokenError, RuntimeError):
        raise unauthorized from None

    user = db.query(User).filter(User.id == user_id).first()
    if (
        user is None
        or user.role != "HR"
        or not user.is_active
        or user.account_status != "PendingVerification"
        or user.company is None
        or user.company.status not in {"Pending", "Corrections Required"}
        or user.token_version != claims.get("token_version", 0)
    ):
        raise unauthorized
    return user


def require_college_access(user: User, college_id: int | None) -> None:
    if college_id is None or user.college_id != college_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to access this college's data",
        )
