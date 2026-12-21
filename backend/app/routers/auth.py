
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.user import UserRole
from app.schemas.auth import HRRegistrationRequest, LoginRequest, LoginResponse
from app.schemas.user import UserResponse
from app.core.security import verify_password, create_access_token
from app.services.auth_service import register_user

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register/hr", response_model=UserResponse, status_code=201)
def register_hr(data: HRRegistrationRequest, db: Session = Depends(get_db)):
    company = data.company
    return register_user(
        db=db,
        full_name=data.full_name,
        email=str(data.email),
        password=data.password,
        phone=data.phone,
        role=UserRole.HR,
        company_name=company.company_name,
        website=company.website,
        industry=company.industry,
        company_size=company.company_size,
        headquarters=company.headquarters,
        country=company.country,
        designation=data.designation,
        recruitment_email=str(company.recruitment_email),
    )


@router.post("/login")
def login(
    login_data: LoginRequest,
    db: Session = Depends(get_db)
):
    user = (
        db.query(User)
        .filter(User.email == login_data.email)
        .first()
    )

    if not user or not verify_password(
        login_data.password,
        user.password_hash
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account is inactive"
        )

    role_value = user.role.value if hasattr(user.role, "value") else str(user.role)
    role_map = {
        "STUDENT": "Student",
        "PROVIDER": "Provider",
        "TPO": "TPO",
        "HR": "HR",
        "ADMIN": "PlatformAdmin",
        "PLATFORM_ADMIN": "PlatformAdmin",
    }
    access_token = create_access_token(user.id, role_value, user.token_version)

    return {
        "accessToken": access_token,
        "tokenType": "bearer",
        "expiresIn": 1800,
        "user": {
            "id": user.id,
            "fullName": user.full_name,
            "email": user.email,
            "phone": user.phone,
            "role": role_map.get(role_value, role_value),
            "collegeId": user.college_id,
            "companyId": user.company_id,
            "providerId": user.provider_id if role_value == "PROVIDER" else None,
            "accountStatus": user.account_status.value if hasattr(user.account_status, "value") else str(user.account_status),
            "isActive": user.is_active,
            "emailVerificationStatus": "Verified" if user.email_verified else "Pending",
        },
    }
