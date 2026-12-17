
from fastapi import (
    APIRouter,
    Depends,
    Request,
    Form,
    File,
    UploadFile
)

from fastapi.exceptions import RequestValidationError
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.core.rate_limiter import limiter

from app.schemas.auth import (
    VerifyEmailRequest,
    ResendVerificationRequest,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    TPORegisterRequest,
    HRRegisterRequest,
    StudentRegisterRequest,
    LoginRequest,
    TokenResponse,
    RefreshRequest,
    LogoutRequest
)

from app.schemas.user import UserResponse

from app.models.user import UserRole, User

from app.services.auth_service import (
    register_user,
    login_user
)
from app.services.document_service import (
    save_verification_document,
    delete_verification_document
)

from app.services.email_verification_service import (
    verify_email_token,
    resend_verification_email
)

from app.services.password_reset_service import (
    request_password_reset,
    reset_password
)

from app.services.refresh_token_service import (
    refresh_token_pair,
    revoke_refresh_token
)

from app.dependencies.auth import get_current_user


router = APIRouter()



# TPO Registration - Multipart Form with Verification Document
@router.post(
    "/register/tpo",
    response_model=UserResponse,
    status_code=201
)
def register_tpo(
    full_name: str = Form(...),
    email: str = Form(...),
    phone: str = Form(...),
    password: str = Form(...),

    college_name: str = Form(...),
    college_type: str = Form(...),
    website: str | None = Form(None),
    college_code: str | None = Form(None),
    university_name: str = Form(...),
    address: str = Form(...),
    city: str = Form(...),
    state: str = Form(...),
    designation: str = Form(...),
    departments: list[str] = Form(...),
    graduation_years: list[int] = Form(...),
    placement_office_email: str = Form(...),
    placement_office_phone: str = Form(...),

    verification_document: UploadFile | None = File(None),

    db: Session = Depends(get_db)
):
    try:
        data = TPORegisterRequest.model_validate({
            "full_name": full_name,
            "email": email,
            "phone": phone,
            "password": password,
            "college_name": college_name,
            "college_type": college_type,
            "website": website,
            "college_code": college_code,
            "university_name": university_name,
            "address": address,
            "city": city,
            "state": state,
            "designation": designation,
            "departments": departments,
            "graduation_years": graduation_years,
            "placement_office_email": placement_office_email,
            "placement_office_phone": placement_office_phone
        })
    except ValidationError as exc:
        raise RequestValidationError(exc.errors())

    document_path = (
        save_verification_document(verification_document, "colleges")
        if verification_document
        else None
    )

    try:
        return register_user(
            db=db,
            full_name=data.full_name,
            email=str(data.email),
            password=data.password,
            phone=data.phone,
            role=UserRole.TPO,

            college_name=data.college_name,
            college_code=data.college_code,
            college_type=data.college_type,
            website=data.website,
            university_name=data.university_name,
            address=data.address,
            city=data.city,
            state=data.state,
            designation=data.designation,
            departments=data.departments,
            graduation_years=data.graduation_years,
            placement_office_email=str(data.placement_office_email),
            placement_office_phone=data.placement_office_phone,

            college_verification_document=document_path
        )
    except Exception:
        if document_path:
            delete_verification_document(document_path)
        raise


# HR Registration - Multipart Form with Verification Document
@router.post(
    "/register/hr",
    response_model=UserResponse,
    status_code=201
)
def register_hr(
    full_name: str = Form(...),
    email: str = Form(...),
    phone: str = Form(...),
    password: str = Form(...),

    company_name: str = Form(...),
    website: str = Form(...),
    industry: str = Form(...),
    company_size: str | None = Form(None),
    headquarters: str = Form(...),
    country: str = Form(...),
    designation: str = Form(...),
    recruitment_email: str = Form(...),

    verification_document: UploadFile = File(...),

    db: Session = Depends(get_db)
):
    try:
        data = HRRegisterRequest.model_validate({
            "full_name": full_name,
            "email": email,
            "phone": phone,
            "password": password,
            "company_name": company_name,
            "website": website,
            "industry": industry,
            "company_size": company_size,
            "headquarters": headquarters,
            "country": country,
            "designation": designation,
            "recruitment_email": recruitment_email
        })
    except ValidationError as exc:
        raise RequestValidationError(exc.errors())

    document_path = save_verification_document(
        verification_document,
        "companies"
    )

    try:
        return register_user(
            db=db,
            full_name=data.full_name,
            email=str(data.email),
            password=data.password,
            phone=data.phone,
            role=UserRole.HR,

            company_name=data.company_name,
            website=data.website,
            industry=data.industry,
            company_size=data.company_size,
            headquarters=data.headquarters,
            country=data.country,
            designation=data.designation,
            recruitment_email=str(data.recruitment_email),

            company_verification_document=document_path
        )
    except Exception:
        delete_verification_document(document_path)
        raise


# Student Registration
@router.post(
    "/register/student",
    response_model=UserResponse,
    status_code=201
)
def register_student(
    data: StudentRegisterRequest,
    db: Session = Depends(get_db)
):
    return register_user(
        db=db,
        full_name=data.full_name,
        email=str(data.email),
        password=data.password,
        phone=data.phone,
        role=UserRole.STUDENT,

        college_id=data.college_id,
        roll_number=data.roll_number,
        degree=data.degree,
        branch=data.branch,
        graduation_year=data.graduation_year
    )


# Common Login for all roles
@router.post(
    "/login",
    response_model=TokenResponse
)
@limiter.limit("5/minute")
def login(
    request: Request,
    data: LoginRequest,
    db: Session = Depends(get_db)
):
    return login_user(
        db=db,
        email=str(data.email),
        password=data.password
    )


# Refresh Access Token
@router.post(
    "/refresh",
    response_model=TokenResponse
)
def refresh(
    data: RefreshRequest,
    db: Session = Depends(get_db)
):
    return refresh_token_pair(
        db=db,
        raw_token=data.refresh_token
    )


# Logout
@router.post("/logout")
def logout(
    data: LogoutRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return revoke_refresh_token(
        db=db,
        user_id=current_user.id,
        raw_token=data.refresh_token
    )


# Get Logged-in User Details
@router.get(
    "/me",
    response_model=UserResponse
)
def get_me(
    current_user: User = Depends(get_current_user)
):
    return current_user


# Verify Email
@router.post("/verify-email")
def verify_email(
    data: VerifyEmailRequest,
    db: Session = Depends(get_db)
):
    return verify_email_token(
        db=db,
        token=data.token
    )


# Resend Verification Email
@router.post("/resend-verification")
def resend_verification(
    data: ResendVerificationRequest,
    db: Session = Depends(get_db)
):
    return resend_verification_email(
        db=db,
        email=str(data.email)
    )


# Forgot Password
@router.post("/forgot-password")
def forgot_password(
    request: ForgotPasswordRequest,
    db: Session = Depends(get_db)
):
    return request_password_reset(
        db=db,
        email=str(request.email)
    )


# Reset Password
@router.post("/reset-password")
def reset_password_endpoint(
    request: ResetPasswordRequest,
    db: Session = Depends(get_db)
):
    return reset_password(
        db=db,
        token=request.token,
        new_password=request.new_password
    )
