
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from fastapi import HTTPException, status

from app.models.user import User, UserRole, AccountStatus
from app.models.platform_setting import PlatformSetting
from app.models.company import Company, CompanyStatus
from app.models.college import College, CollegeStatus
from app.models.tpo_profile import TPOProfile
from app.models.hr_profile import HRProfile
from app.models.student_profile import StudentProfile

from app.core.security import hash_password, verify_password

from app.services.refresh_token_service import generate_token_pair
from app.services.email_verification_service import create_email_verification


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


# ---------------------------------------------------------
# USER REGISTRATION
# ---------------------------------------------------------

def register_user(
    db: Session,
    full_name: str,
    email: str,
    password: str,
    role: UserRole,
    phone: str | None = None,

    # Student fields
    college_id: int | None = None,
    roll_number: str | None = None,
    degree: str | None = None,
    branch: str | None = None,
    graduation_year: int | None = None,

    # TPO / College fields
    college_name: str | None = None,
    college_code: str | None = None,
    college_type: str | None = None,
    website: str | None = None,
    university_name: str | None = None,
    address: str | None = None,
    city: str | None = None,
    state: str | None = None,
    departments: list[str] | None = None,
    graduation_years: list[int] | None = None,
    placement_office_email: str | None = None,
    placement_office_phone: str | None = None,

    # HR / Company fields
    company_name: str | None = None,
    industry: str | None = None,
    company_size: str | None = None,
    headquarters: str | None = None,
    country: str | None = None,
    designation: str | None = None,
    recruitment_email: str | None = None,

    # Verification documents
    college_verification_document: str | None = None,
    company_verification_document: str | None = None
):

    # 1. Prevent public Platform Admin registration.
    if role not in [
        UserRole.TPO,
        UserRole.HR,
        UserRole.STUDENT
    ]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Public registration is not allowed for this role"
        )

    # 2. Load platform settings.
    platform_settings = get_platform_settings(db)

    # 3. Check registration permissions.
    registration_controls = {
        UserRole.STUDENT: platform_settings.student_registration_enabled,
        UserRole.TPO: platform_settings.tpo_registration_enabled,
        UserRole.HR: platform_settings.hr_registration_enabled,
    }

    if not registration_controls.get(role, False):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"{role.value} registration is currently disabled"
        )

    # 4. Validate password length.
    if len(password) < platform_settings.minimum_password_length:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Password must contain at least "
                f"{platform_settings.minimum_password_length} characters"
            )
        )

    email = email.strip().lower()
    full_name = full_name.strip()

    if phone:
        phone = phone.strip()

    # 5. Check duplicate email.
    existing_user = db.query(User).filter(
        User.email == email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered"
        )

    college = None

    try:

        # 6. TPO registration: create a pending college.
        if role == UserRole.TPO:

            if not all([
                college_name,
                college_type,
                website,
                university_name,
                address,
                city,
                state,
                designation,
                departments,
                graduation_years,
                placement_office_email,
                placement_office_phone
            ]):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Required college registration details are missing"
                )

            college_name = college_name.strip()

            if college_code:
                college_code = college_code.strip().upper()

                existing_college = db.query(College).filter(
                    College.college_code == college_code
                ).first()

                if existing_college:
                    raise HTTPException(
                        status_code=status.HTTP_409_CONFLICT,
                        detail="This college code is already registered"
                    )

            college = College(
                college_name=college_name,
                college_code=college_code or None,
                college_type=college_type.strip(),
                website=website.strip(),
                university_name=university_name.strip(),
                address=address.strip(),
                city=city.strip(),
                state=state.strip(),
                departments=departments,
                graduation_years=graduation_years,
                placement_office_email=str(
                    placement_office_email
                ).strip().lower(),
                placement_office_phone=placement_office_phone.strip(),
                verification_document=college_verification_document,
                status=CollegeStatus.PENDING_APPROVAL
            )

            db.add(college)
            db.flush()

        # 7. Student registration: select an approved college.
        elif role == UserRole.STUDENT:

            if college_id is None:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="College selection is required"
                )

            college = db.query(College).filter(
                College.id == college_id,
                College.status == CollegeStatus.APPROVED
            ).first()

            if not college:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Selected college does not exist or is not approved"
                )

            if not all([
                degree,
                branch,
                graduation_year
            ]):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Degree, branch and graduation year are required"
                )

            # Student ID is optional.
            if roll_number:
                roll_number = roll_number.strip().upper()

                existing_student = db.query(StudentProfile).filter(
                    StudentProfile.college_id == college_id,
                    StudentProfile.roll_number == roll_number
                ).first()

                if existing_student:
                    raise HTTPException(
                        status_code=status.HTTP_409_CONFLICT,
                        detail="This student ID is already registered for this college"
                    )

        # 8. HR registration: validate company information.
        elif role == UserRole.HR:

            if not all([
                company_name,
                website,
                industry,
                headquarters,
                country,
                designation,
                recruitment_email
            ]):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Required company registration details are missing"
                )

        # 9. Determine initial account status.
        if platform_settings.require_email_verification:
            initial_status = AccountStatus.PENDING_EMAIL

        elif role in [UserRole.TPO, UserRole.HR]:
            initial_status = (
                AccountStatus.PENDING_VERIFICATION
                if platform_settings.require_tpo_hr_approval
                else AccountStatus.ACTIVE
            )

        elif role == UserRole.STUDENT:
            initial_status = (
                AccountStatus.PENDING_VERIFICATION
                if platform_settings.require_student_approval
                else AccountStatus.ACTIVE
            )

        # 10. Create common User account.
        user = User(
            full_name=full_name,
            email=email,
            phone=phone,
            password_hash=hash_password(password),
            role=role,
            account_status=initial_status,
            email_verified=not platform_settings.require_email_verification,
            is_active=True
        )

        db.add(user)
        db.flush()

        # 11. Create role-specific profile.
        if role == UserRole.TPO:

            profile = TPOProfile(
                user_id=user.id,
                college_id=college.id,
                designation=designation.strip()
            )

            db.add(profile)

        elif role == UserRole.HR:

            normalized_company_name = company_name.strip()
            normalized_website = website.strip().rstrip("/")

            company = db.query(Company).filter(
                Company.company_name.ilike(normalized_company_name),
                Company.website.ilike(normalized_website)
            ).first()

            if not company:
                company = Company(
                    company_name=normalized_company_name,
                    website=normalized_website,
                    industry=industry.strip(),
                    company_size=(
                        company_size.strip()
                        if company_size else None
                    ),
                    headquarters=headquarters.strip(),
                    country=country.strip(),
                    verification_document=company_verification_document,
                    status=CompanyStatus.PENDING_APPROVAL
                )

                db.add(company)
                db.flush()

            profile = HRProfile(
                user_id=user.id,
                company_id=company.id,
                designation=designation.strip(),
                recruitment_email=str(
                    recruitment_email
                ).strip().lower()
            )

            db.add(profile)

        elif role == UserRole.STUDENT:

            profile = StudentProfile(
                user_id=user.id,
                college_id=college_id,
                roll_number=roll_number or None,
                degree=degree.strip(),
                branch=branch.strip(),
                graduation_year=graduation_year
            )

            db.add(profile)

        # 12. Commit registration.
        db.commit()
        db.refresh(user)

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Registration conflicts with an existing account, college or profile"
        )

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()
        raise

    # 13. Send verification email only when enabled.
    if platform_settings.require_email_verification:
        try:
            create_email_verification(
                db=db,
                user=user
            )

        except Exception as exc:
            db.rollback()

            print(
                f"Registration succeeded, but verification email failed "
                f"for {user.email}: {exc}"
            )

    return user


# ---------------------------------------------------------
# COMMON LOGIN
# ---------------------------------------------------------

def login_user(
    db: Session,
    email: str,
    password: str
):

    email = email.strip().lower()

    platform_settings = get_platform_settings(db)

    user = db.query(User).filter(
        User.email == email
    ).first()

    # 1. Validate credentials.
    if not user or not verify_password(
        password,
        user.password_hash
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )

    # 2. Enforce email verification.
    if (
        platform_settings.require_email_verification
        and not user.email_verified
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Please verify your email address before logging in"
        )

    # 3. Handle legacy accounts pending email verification
    # when email verification has been disabled.
    if (
        user.account_status == AccountStatus.PENDING_EMAIL
        and not platform_settings.require_email_verification
    ):

        if user.role in [UserRole.TPO, UserRole.HR]:
            user.account_status = (
                AccountStatus.PENDING_VERIFICATION
                if platform_settings.require_tpo_hr_approval
                else AccountStatus.ACTIVE
            )

        elif user.role == UserRole.STUDENT:
            user.account_status = (
                AccountStatus.PENDING_VERIFICATION
                if platform_settings.require_student_approval
                else AccountStatus.ACTIVE
            )

        user.email_verified = True
        db.commit()
        db.refresh(user)

    # 4. Check account status.
    if user.account_status == AccountStatus.PENDING_VERIFICATION:
        detail = "Your account is waiting for administrator approval"

    elif user.account_status == AccountStatus.REJECTED:
        detail = "Your account registration has been rejected. Please contact support"

    elif user.account_status == AccountStatus.DISABLED:
        detail = "Your account has been disabled. Please contact support"

    elif user.account_status == AccountStatus.SUSPENDED:
        detail = "Your account has been suspended. Please contact support"

    elif user.account_status != AccountStatus.ACTIVE:
        detail = "Your account is not active. Please contact support"

    else:
        detail = None

    if detail:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=detail
        )

    # 5. Check active flag.
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account is inactive. Please contact support"
        )

    # 6. TPO organization approval.
    if user.role == UserRole.TPO:

        tpo_profile = db.query(TPOProfile).filter(
            TPOProfile.user_id == user.id
        ).first()

        if not tpo_profile:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="TPO profile not found. Please contact support"
            )

        college = db.query(College).filter(
            College.id == tpo_profile.college_id
        ).first()

        if not college:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Associated college not found. Please contact support"
            )

        if college.status != CollegeStatus.APPROVED:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Your college is not approved. Please contact the administrator"
            )

    # 7. HR organization approval.
    elif user.role == UserRole.HR:

        hr_profile = db.query(HRProfile).filter(
            HRProfile.user_id == user.id
        ).first()

        if not hr_profile:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="HR profile not found. Please contact support"
            )

        company = db.query(Company).filter(
            Company.id == hr_profile.company_id
        ).first()

        if not company:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Associated company not found. Please contact support"
            )

        if company.status != CompanyStatus.APPROVED:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Your company is not approved. Please contact the administrator"
            )

    # 8. Student college approval.
    elif user.role == UserRole.STUDENT:

        student_profile = db.query(StudentProfile).filter(
            StudentProfile.user_id == user.id
        ).first()

        if not student_profile:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Student profile not found. Please contact support"
            )

        college = db.query(College).filter(
            College.id == student_profile.college_id
        ).first()

        if not college or college.status != CollegeStatus.APPROVED:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Your associated college is not approved. Please contact support"
            )

    # 9. Generate access and refresh tokens.
    return generate_token_pair(
        db=db,
        user=user
    )
