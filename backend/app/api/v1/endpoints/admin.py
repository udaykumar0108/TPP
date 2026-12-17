
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.db.session import get_db

from app.models.user import User, UserRole, AccountStatus
from app.models.college import College, CollegeStatus
from app.models.tpo_profile import TPOProfile
from app.models.verification_history import OrganizationVerificationHistory
from app.models.company import Company, CompanyStatus
from app.models.hr_profile import HRProfile
from app.schemas.admin import (
    OrganizationRejectRequest,
    OrganizationCorrectionRequest,
    AdminProfileUpdateRequest,
    AdminChangePasswordRequest,
    StudentStatusUpdateRequest,
)

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.db.session import get_db

from app.models.user import User, UserRole, AccountStatus
from app.models.college import College, CollegeStatus
from app.models.tpo_profile import TPOProfile
from app.models.verification_history import OrganizationVerificationHistory
from app.models.company import Company, CompanyStatus
from app.models.hr_profile import HRProfile
from app.models.platform_setting import PlatformSetting

from app.schemas.admin import (
    OrganizationRejectRequest,
    OrganizationCorrectionRequest,
    AdminProfileUpdateRequest,
    AdminChangePasswordRequest,
    StudentStatusUpdateRequest,
    PlatformSettingsUpdateRequest,
)

from app.core.permissions import allow_roles
from app.core.security import hash_password, verify_password


from app.schemas.admin import (
    OrganizationRejectRequest,
    OrganizationCorrectionRequest,
)

from app.core.permissions import allow_roles
from app.core.security import hash_password, verify_password
from app.schemas.admin import (
    OrganizationRejectRequest,
    OrganizationCorrectionRequest,
    AdminProfileUpdateRequest,
    AdminChangePasswordRequest,
)


router = APIRouter()


# --------------------------------------------------
# COMMON HELPER
# --------------------------------------------------

def format_user(user: User):
    return {
        "id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "role": user.role.value,
        "account_status": user.account_status.value,
        "email_verified": user.email_verified,
        "is_active": user.is_active,
        "created_at": user.created_at,
    }


# --------------------------------------------------
# COLLEGE VERIFICATION ACTION HELPER
# --------------------------------------------------

def update_college_verification(
    college_id: int,
    admin: User,
    db: Session,
    action: str,
    new_status: CollegeStatus,
    notes: str | None = None,
):
    college = (
        db.query(College)
        .filter(College.id == college_id)
        .with_for_update()
        .first()
    )

    if not college:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="College not found",
        )

    allowed_previous_statuses = [
        CollegeStatus.PENDING_APPROVAL,
        CollegeStatus.CORRECTIONS_REQUIRED,
    ]

    if college.status not in allowed_previous_statuses:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot review a college with status {college.status.value}",
        )

    previous_status = college.status.value

    try:
        college.status = new_status

        tpo_profiles = (
            db.query(TPOProfile)
            .filter(TPOProfile.college_id == college.id)
            .all()
        )

        for profile in tpo_profiles:
            user = (
                db.query(User)
                .filter(User.id == profile.user_id)
                .with_for_update()
                .first()
            )

            if not user:
                continue

            # Activate only accounts awaiting administrator approval.
            if (
                new_status == CollegeStatus.APPROVED
                and user.account_status == AccountStatus.PENDING_VERIFICATION
            ):
                user.account_status = AccountStatus.ACTIVE
                user.is_active = True

            # Reject eligible accounts.
            elif new_status == CollegeStatus.REJECTED:
                if user.account_status in [
                    AccountStatus.ACTIVE,
                    AccountStatus.PENDING_VERIFICATION,
                    AccountStatus.PENDING_EMAIL,
                ]:
                    user.account_status = AccountStatus.REJECTED
                    user.is_active = False

            # Request corrections for active or pending accounts.
            elif new_status == CollegeStatus.CORRECTIONS_REQUIRED:
                if user.account_status in [
                    AccountStatus.ACTIVE,
                    AccountStatus.PENDING_VERIFICATION,
                ]:
                    user.account_status = AccountStatus.PENDING_VERIFICATION
                    user.is_active = False

        history = OrganizationVerificationHistory(
            college_id=college.id,
            admin_user_id=admin.id,
            action=action,
            previous_status=previous_status,
            new_status=new_status.value,
            notes=notes,
        )

        db.add(history)
        db.commit()
        db.refresh(college)

        return {
            "message": f"College {action.lower()} successfully",
            "organization_id": college.id,
            "status": college.status.value,
        }

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# 1. COLLEGE VERIFICATION LIST
# --------------------------------------------------

@router.get("/colleges")
def get_colleges(
    search: str | None = None,
    college_status: CollegeStatus | None = None,
    page: int = 1,
    limit: int = 10,
    db: Session = Depends(get_db),
    admin=Depends(allow_roles(UserRole.PLATFORM_ADMIN)),
):
    if page < 1 or limit < 1 or limit > 100:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid pagination values",
        )

    query = db.query(College)

    if search and search.strip():
        search_term = f"%{search.strip()}%"

        query = query.filter(
            or_(
                College.college_name.ilike(search_term),
                College.college_code.ilike(search_term),
                College.city.ilike(search_term),
                College.state.ilike(search_term),
            )
        )

    if college_status:
        query = query.filter(
            College.status == college_status
        )

    total = query.count()

    colleges = (
        query
        .order_by(College.created_at.desc())
        .offset((page - 1) * limit)
        .limit(limit)
        .all()
    )

    results = []

    for college in colleges:
        tpo_profiles = (
            db.query(TPOProfile)
            .filter(TPOProfile.college_id == college.id)
            .all()
        )

        contacts = []

        for profile in tpo_profiles:
            user = (
                db.query(User)
                .filter(User.id == profile.user_id)
                .first()
            )

            if user:
                contacts.append({
                    "id": user.id,
                    "full_name": user.full_name,
                    "email": user.email,
                    "phone": user.phone,
                    "designation": profile.designation,
                    "account_status": user.account_status.value,
                })

        results.append({
            "id": college.id,
            "college_name": college.college_name,
            "college_code": college.college_code,
            "university_name": college.university_name,
            "college_type": college.college_type,
            "city": college.city,
            "state": college.state,
            "status": college.status.value,
            "verification_document": college.verification_document,
            "created_at": college.created_at,
            "tpo_contacts": contacts,
        })

    return {
        "total": total,
        "page": page,
        "limit": limit,
        "total_pages": (total + limit - 1) // limit,
        "colleges": results,
    }


# --------------------------------------------------
# 2. COLLEGE VERIFICATION DETAILS
# --------------------------------------------------

@router.get("/colleges/{college_id}")
def get_college_details(
    college_id: int,
    db: Session = Depends(get_db),
    admin=Depends(allow_roles(UserRole.PLATFORM_ADMIN)),
):
    college = (
        db.query(College)
        .filter(College.id == college_id)
        .first()
    )

    if not college:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="College not found",
        )

    tpo_profiles = (
        db.query(TPOProfile)
        .filter(TPOProfile.college_id == college.id)
        .all()
    )

    contacts = []

    for profile in tpo_profiles:
        user = (
            db.query(User)
            .filter(User.id == profile.user_id)
            .first()
        )

        if user:
            contacts.append({
                "id": user.id,
                "full_name": user.full_name,
                "email": user.email,
                "phone": user.phone,
                "designation": profile.designation,
                "account_status": user.account_status.value,
                "is_active": user.is_active,
            })

    history_records = (
        db.query(OrganizationVerificationHistory)
        .filter(
            OrganizationVerificationHistory.college_id == college.id
        )
        .order_by(
            OrganizationVerificationHistory.created_at.desc()
        )
        .all()
    )

    history = []

    for record in history_records:
        reviewer = (
            db.query(User)
            .filter(User.id == record.admin_user_id)
            .first()
        )

        history.append({
            "id": record.id,
            "action": record.action,
            "previous_status": record.previous_status,
            "new_status": record.new_status,
            "notes": record.notes,
            "reviewed_by": (
                reviewer.full_name if reviewer else None
            ),
            "reviewed_at": record.created_at,
        })

    return {
        "id": college.id,
        "college_name": college.college_name,
        "college_code": college.college_code,
        "college_type": college.college_type,
        "university_name": college.university_name,
        "website": college.website,
        "address": college.address,
        "city": college.city,
        "state": college.state,
        "departments": college.departments,
        "graduation_years": college.graduation_years,
        "placement_office_email": college.placement_office_email,
        "placement_office_phone": college.placement_office_phone,
        "verification_document": college.verification_document,
        "status": college.status.value,
        "created_at": college.created_at,
        "tpo_contacts": contacts,
        "verification_history": history,
    }


# --------------------------------------------------
# 3. COMPANY VERIFICATION LIST
# --------------------------------------------------

@router.get("/companies")
def get_companies(
    search: str | None = None,
    company_status: CompanyStatus | None = None,
    page: int = 1,
    limit: int = 10,
    db: Session = Depends(get_db),
    admin=Depends(allow_roles(UserRole.PLATFORM_ADMIN)),
):
    if page < 1 or limit < 1 or limit > 100:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid pagination values",
        )

    query = db.query(Company)

    if search and search.strip():
        search_term = f"%{search.strip()}%"

        query = query.filter(
            or_(
                Company.company_name.ilike(search_term),
                Company.industry.ilike(search_term),
                Company.headquarters.ilike(search_term),
                Company.country.ilike(search_term),
            )
        )

    if company_status:
        query = query.filter(
            Company.status == company_status
        )

    total = query.count()

    companies = (
        query
        .order_by(Company.created_at.desc())
        .offset((page - 1) * limit)
        .limit(limit)
        .all()
    )

    results = []

    for company in companies:
        hr_profiles = (
            db.query(HRProfile)
            .filter(HRProfile.company_id == company.id)
            .all()
        )

        contacts = []

        for profile in hr_profiles:
            user = (
                db.query(User)
                .filter(User.id == profile.user_id)
                .first()
            )

            if user:
                contacts.append({
                    "id": user.id,
                    "full_name": user.full_name,
                    "email": user.email,
                    "phone": user.phone,
                    "designation": profile.designation,
                    "recruitment_email": profile.recruitment_email,
                    "account_status": user.account_status.value,
                })

        results.append({
            "id": company.id,
            "company_name": company.company_name,
            "website": company.website,
            "industry": company.industry,
            "company_size": company.company_size,
            "headquarters": company.headquarters,
            "country": company.country,
            "status": company.status.value,
            "created_at": company.created_at,
            "hr_contacts": contacts,
        })

    return {
        "total": total,
        "page": page,
        "limit": limit,
        "total_pages": (total + limit - 1) // limit,
        "companies": results,
    }


# --------------------------------------------------
# 4. COMPANY VERIFICATION DETAILS
# --------------------------------------------------

@router.get("/companies/{company_id}")
def get_company_details(
    company_id: int,
    db: Session = Depends(get_db),
    admin=Depends(allow_roles(UserRole.PLATFORM_ADMIN)),
):
    company = (
        db.query(Company)
        .filter(Company.id == company_id)
        .first()
    )

    if not company:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company not found",
        )

    hr_profiles = (
        db.query(HRProfile)
        .filter(HRProfile.company_id == company.id)
        .all()
    )

    contacts = []

    for profile in hr_profiles:
        user = (
            db.query(User)
            .filter(User.id == profile.user_id)
            .first()
        )

        if user:
            contacts.append({
                "id": user.id,
                "full_name": user.full_name,
                "email": user.email,
                "phone": user.phone,
                "designation": profile.designation,
                "recruitment_email": profile.recruitment_email,
                "account_status": user.account_status.value,
                "is_active": user.is_active,
            })

    history_records = (
        db.query(OrganizationVerificationHistory)
        .filter(
            OrganizationVerificationHistory.company_id == company.id
        )
        .order_by(
            OrganizationVerificationHistory.created_at.desc()
        )
        .all()
    )

    history = []

    for record in history_records:
        reviewer = (
            db.query(User)
            .filter(User.id == record.admin_user_id)
            .first()
        )

        history.append({
            "id": record.id,
            "action": record.action,
            "previous_status": record.previous_status,
            "new_status": record.new_status,
            "notes": record.notes,
            "reviewed_by": (
                reviewer.full_name if reviewer else None
            ),
            "reviewed_at": record.created_at,
        })

    return {
        "id": company.id,
        "company_name": company.company_name,
        "website": company.website,
        "industry": company.industry,
        "company_size": company.company_size,
        "headquarters": company.headquarters,
        "country": company.country,
        "verification_document": company.verification_document,
        "status": company.status.value,
        "created_at": company.created_at,
        "hr_contacts": contacts,
        "verification_history": history,
    }


# --------------------------------------------------
# 5. COMPANY VERIFICATION ACTION HELPER
# --------------------------------------------------

def update_company_verification(
    company_id: int,
    admin: User,
    db: Session,
    action: str,
    new_status: CompanyStatus,
    notes: str | None = None,
):
    company = (
        db.query(Company)
        .filter(Company.id == company_id)
        .with_for_update()
        .first()
    )

    if not company:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company not found",
        )

    allowed_previous_statuses = [
        CompanyStatus.PENDING_APPROVAL,
        CompanyStatus.CORRECTIONS_REQUIRED,
    ]

    if company.status not in allowed_previous_statuses:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot review a company with status {company.status.value}",
        )

    previous_status = company.status.value

    try:
        company.status = new_status

        hr_profiles = (
            db.query(HRProfile)
            .filter(HRProfile.company_id == company.id)
            .all()
        )

        for profile in hr_profiles:
            user = (
                db.query(User)
                .filter(User.id == profile.user_id)
                .with_for_update()
                .first()
            )

            if not user:
                continue

            # Approve only HR accounts awaiting administrator verification.
            if (
                new_status == CompanyStatus.APPROVED
                and user.account_status == AccountStatus.PENDING_VERIFICATION
            ):
                user.account_status = AccountStatus.ACTIVE
                user.is_active = True

            # Reject eligible HR accounts.
            # Preserve disabled, suspended, and already rejected accounts.
            elif new_status == CompanyStatus.REJECTED:
                if user.account_status in [
                    AccountStatus.ACTIVE,
                    AccountStatus.PENDING_VERIFICATION,
                    AccountStatus.PENDING_EMAIL,
                ]:
                    user.account_status = AccountStatus.REJECTED
                    user.is_active = False

            # Request corrections for active or pending HR accounts.
            elif new_status == CompanyStatus.CORRECTIONS_REQUIRED:
                if user.account_status in [
                    AccountStatus.ACTIVE,
                    AccountStatus.PENDING_VERIFICATION,
                ]:
                    user.account_status = AccountStatus.PENDING_VERIFICATION
                    user.is_active = False

        history = OrganizationVerificationHistory(
            company_id=company.id,
            admin_user_id=admin.id,
            action=action,
            previous_status=previous_status,
            new_status=new_status.value,
            notes=notes,
        )

        db.add(history)
        db.commit()
        db.refresh(company)

        return {
            "message": f"Company {action.lower()} successfully",
            "organization_id": company.id,
            "status": company.status.value,
        }

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# 6. APPROVE COMPANY
# --------------------------------------------------

@router.post("/companies/{company_id}/approve")
def approve_company(
    company_id: int,
    db: Session = Depends(get_db),
    admin=Depends(allow_roles(UserRole.PLATFORM_ADMIN)),
):
    return update_company_verification(
        company_id=company_id,
        admin=admin,
        db=db,
        action="APPROVED",
        new_status=CompanyStatus.APPROVED,
    )


# --------------------------------------------------
# 7. REJECT COMPANY
# --------------------------------------------------

@router.post("/companies/{company_id}/reject")
def reject_company(
    company_id: int,
    request: OrganizationRejectRequest,
    db: Session = Depends(get_db),
    admin=Depends(allow_roles(UserRole.PLATFORM_ADMIN)),
):
    return update_company_verification(
        company_id=company_id,
        admin=admin,
        db=db,
        action="REJECTED",
        new_status=CompanyStatus.REJECTED,
        notes=request.reason,
    )


# --------------------------------------------------
# 8. REQUEST COMPANY CORRECTIONS
# --------------------------------------------------

@router.post("/companies/{company_id}/request-corrections")
def request_company_corrections(
    company_id: int,
    request: OrganizationCorrectionRequest,
    db: Session = Depends(get_db),
    admin=Depends(allow_roles(UserRole.PLATFORM_ADMIN)),
):
    return update_company_verification(
        company_id=company_id,
        admin=admin,
        db=db,
        action="CORRECTIONS_REQUIRED",
        new_status=CompanyStatus.CORRECTIONS_REQUIRED,
        notes=request.notes,
    )


# --------------------------------------------------
# 9. APPROVE COLLEGE
# --------------------------------------------------

@router.post("/colleges/{college_id}/approve")
def approve_college(
    college_id: int,
    db: Session = Depends(get_db),
    admin=Depends(allow_roles(UserRole.PLATFORM_ADMIN)),
):
    return update_college_verification(
        college_id=college_id,
        admin=admin,
        db=db,
        action="APPROVED",
        new_status=CollegeStatus.APPROVED,
    )


# --------------------------------------------------
# 10. REJECT COLLEGE
# --------------------------------------------------

@router.post("/colleges/{college_id}/reject")
def reject_college(
    college_id: int,
    request: OrganizationRejectRequest,
    db: Session = Depends(get_db),
    admin=Depends(allow_roles(UserRole.PLATFORM_ADMIN)),
):
    return update_college_verification(
        college_id=college_id,
        admin=admin,
        db=db,
        action="REJECTED",
        new_status=CollegeStatus.REJECTED,
        notes=request.reason,
    )


# --------------------------------------------------
# 11. REQUEST COLLEGE CORRECTIONS
# --------------------------------------------------

@router.post("/colleges/{college_id}/request-corrections")
def request_college_corrections(
    college_id: int,
    request: OrganizationCorrectionRequest,
    db: Session = Depends(get_db),
    admin=Depends(allow_roles(UserRole.PLATFORM_ADMIN)),
):
    return update_college_verification(
        college_id=college_id,
        admin=admin,
        db=db,
        action="CORRECTIONS_REQUIRED",
        new_status=CollegeStatus.CORRECTIONS_REQUIRED,
        notes=request.notes,
    )


# --------------------------------------------------
# 12. GET PENDING TPO REGISTRATIONS
# --------------------------------------------------

@router.get("/tpo-requests")
def get_tpo_requests(
    db: Session = Depends(get_db),
    admin=Depends(allow_roles(UserRole.PLATFORM_ADMIN)),
):
    results = (
        db.query(User, TPOProfile, College)
        .join(TPOProfile, TPOProfile.user_id == User.id)
        .join(College, College.id == TPOProfile.college_id)
        .filter(
            User.role == UserRole.TPO,
            User.account_status == AccountStatus.PENDING_VERIFICATION,
            College.status.in_([
                CollegeStatus.PENDING_APPROVAL,
                CollegeStatus.CORRECTIONS_REQUIRED,
                CollegeStatus.APPROVED,
            ]),
        )
        .order_by(User.created_at.desc())
        .all()
    )

    requests = []

    for user, profile, college in results:
        requests.append({
            "user": format_user(user),
            "designation": profile.designation,
            "college": {
                "id": college.id,
                "college_name": college.college_name,
                "college_code": college.college_code,
                "university_name": college.university_name,
                "address": college.address,
                "city": college.city,
                "state": college.state,
                "status": college.status.value,
            },
        })

    return {
        "total": len(requests),
        "requests": requests,
    }


# --------------------------------------------------
# 13. GET PENDING HR REGISTRATIONS
# --------------------------------------------------

@router.get("/hr-requests")
def get_hr_requests(
    db: Session = Depends(get_db),
    admin=Depends(allow_roles(UserRole.PLATFORM_ADMIN)),
):
    results = (
        db.query(User, HRProfile, Company)
        .join(HRProfile, HRProfile.user_id == User.id)
        .join(Company, Company.id == HRProfile.company_id)
        .filter(
            User.role == UserRole.HR,
            User.account_status == AccountStatus.PENDING_VERIFICATION,
        )
        .order_by(User.created_at.desc())
        .all()
    )

    requests = []

    for user, profile, company in results:
        requests.append({
            "user": format_user(user),
            "designation": profile.designation,
            "recruitment_email": profile.recruitment_email,
            "company": {
                "id": company.id,
                "company_name": company.company_name,
                "website": company.website,
                "industry": company.industry,
                "company_size": company.company_size,
                "headquarters": company.headquarters,
                "country": company.country,
                "status": company.status.value,
                "verification_document": company.verification_document,
            },
        })

    return {
        "total": len(requests),
        "requests": requests,
    }


# --------------------------------------------------
# 14. APPROVE TPO OR HR USER
# --------------------------------------------------

@router.patch("/users/{user_id}/approve")
def approve_user(
    user_id: int,
    db: Session = Depends(get_db),
    admin=Depends(allow_roles(UserRole.PLATFORM_ADMIN)),
):
    user = (
        db.query(User)
        .filter(
            User.id == user_id,
            User.role.in_([UserRole.TPO, UserRole.HR]),
        )
        .first()
    )

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="TPO or HR account not found",
        )

    if user.account_status != AccountStatus.PENDING_VERIFICATION:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Account is not pending approval",
        )

    try:
        # TPO approval
        if user.role == UserRole.TPO:
            profile = (
                db.query(TPOProfile)
                .filter(TPOProfile.user_id == user.id)
                .first()
            )

            if not profile:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="TPO profile not found",
                )

            college = (
                db.query(College)
                .filter(College.id == profile.college_id)
                .first()
            )

            if not college:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="TPO college not found",
                )

            # Case 1: College already approved.
            if college.status == CollegeStatus.APPROVED:
                user.account_status = AccountStatus.ACTIVE
                user.is_active = True

                db.commit()
                db.refresh(user)

                return {
                    "message": "TPO account approved successfully",
                    "user": format_user(user),
                }

            # Case 2: College awaiting approval.
            if college.status in [
                CollegeStatus.PENDING_APPROVAL,
                CollegeStatus.CORRECTIONS_REQUIRED,
            ]:
                update_college_verification(
                    college_id=college.id,
                    admin=admin,
                    db=db,
                    action="APPROVED",
                    new_status=CollegeStatus.APPROVED,
                )

                db.refresh(user)

                return {
                    "message": "TPO and college approved successfully",
                    "user": format_user(user),
                }

            # Case 3: Rejected or otherwise ineligible college.
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="TPO cannot be approved because the college is not eligible",
            )

        # HR approval
        hr_profile = (
            db.query(HRProfile)
            .filter(HRProfile.user_id == user.id)
            .first()
        )

        if not hr_profile:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="HR profile not found",
            )

        company = (
            db.query(Company)
            .filter(Company.id == hr_profile.company_id)
            .first()
        )

        if not company:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="HR company not found",
            )

        if company.status != CompanyStatus.APPROVED:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="HR account cannot be approved until its company is approved",
            )

        user.account_status = AccountStatus.ACTIVE
        user.is_active = True

        db.commit()
        db.refresh(user)

        return {
            "message": "HR account approved successfully",
            "user": format_user(user),
        }

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# 15. REJECT TPO OR HR USER
# --------------------------------------------------

@router.patch("/users/{user_id}/reject")
def reject_user(
    user_id: int,
    db: Session = Depends(get_db),
    admin=Depends(allow_roles(UserRole.PLATFORM_ADMIN)),
):
    user = (
        db.query(User)
        .filter(
            User.id == user_id,
            User.role.in_([UserRole.TPO, UserRole.HR]),
        )
        .first()
    )

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="TPO or HR account not found",
        )

    if user.account_status != AccountStatus.PENDING_VERIFICATION:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Account is not pending approval",
        )

    try:
        if user.role == UserRole.TPO:
            profile = (
                db.query(TPOProfile)
                .filter(TPOProfile.user_id == user.id)
                .first()
            )

            if not profile:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="TPO profile not found",
                )

            college = (
                db.query(College)
                .filter(College.id == profile.college_id)
                .first()
            )

            if not college:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="TPO college not found",
                )

            # Reject only this TPO account.
            user.account_status = AccountStatus.REJECTED
            user.is_active = False

            db.commit()
            db.refresh(user)

            return {
                "message": "TPO account rejected successfully",
                "user": format_user(user),
            }

        # HR rejection
        hr_profile = (
            db.query(HRProfile)
            .filter(HRProfile.user_id == user.id)
            .first()
        )

        if not hr_profile:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="HR profile not found",
            )

        user.account_status = AccountStatus.REJECTED
        user.is_active = False

        db.commit()
        db.refresh(user)

        return {
            "message": "HR account rejected successfully",
            "user": format_user(user),
        }

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# PLATFORM ADMIN USER DIRECTORY
# --------------------------------------------------

@router.get("/users")
def list_users(
    q: str | None = None,
    page: int = 1,
    limit: int = 25,
    db: Session = Depends(get_db),
    admin=Depends(allow_roles(UserRole.PLATFORM_ADMIN)),
):
    if page < 1 or limit < 1 or limit > 100:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid pagination values",
        )

    query = db.query(User)
    if q and q.strip():
        search_term = f"%{q.strip()}%"
        query = query.filter(
            or_(
                User.full_name.ilike(search_term),
                User.email.ilike(search_term),
            )
        )

    total = query.count()
    users = (
        query.order_by(User.created_at.desc(), User.id.desc())
        .offset((page - 1) * limit)
        .limit(limit)
        .all()
    )

    return {
        "total": total,
        "page": page,
        "limit": limit,
        "total_pages": (total + limit - 1) // limit,
        "users": [
            {
                "id": user.id,
                "full_name": user.full_name,
                "email": user.email,
                "phone": user.phone,
                "role": user.role.value,
                "account_status": user.account_status.value,
                "email_verified": user.email_verified,
                "is_active": user.is_active,
                "created_at": user.created_at,
            }
            for user in users
        ],
    }


# --------------------------------------------------
# 16. PLATFORM ADMIN DASHBOARD STATISTICS
# --------------------------------------------------

@router.get("/dashboard/stats")
def get_dashboard_stats(
    db: Session = Depends(get_db),
    admin=Depends(allow_roles(UserRole.PLATFORM_ADMIN)),
):
    total_users = db.query(User).count()

    total_tpos = db.query(User).filter(
        User.role == UserRole.TPO
    ).count()

    total_hrs = db.query(User).filter(
        User.role == UserRole.HR
    ).count()

    total_students = db.query(User).filter(
        User.role == UserRole.STUDENT
    ).count()

    # College statistics
    total_colleges = db.query(College).count()

    pending_colleges = db.query(College).filter(
        College.status == CollegeStatus.PENDING_APPROVAL
    ).count()

    approved_colleges = db.query(College).filter(
        College.status == CollegeStatus.APPROVED
    ).count()

    colleges_requiring_corrections = db.query(College).filter(
        College.status == CollegeStatus.CORRECTIONS_REQUIRED
    ).count()

    # Company statistics
    total_companies = db.query(Company).count()

    pending_companies = db.query(Company).filter(
        Company.status == CompanyStatus.PENDING_APPROVAL
    ).count()

    approved_companies = db.query(Company).filter(
        Company.status == CompanyStatus.APPROVED
    ).count()

    companies_requiring_corrections = db.query(Company).filter(
        Company.status == CompanyStatus.CORRECTIONS_REQUIRED
    ).count()

    # Pending user requests
    pending_tpos = db.query(User).filter(
        User.role == UserRole.TPO,
        User.account_status == AccountStatus.PENDING_VERIFICATION,
    ).count()

    pending_hrs = db.query(User).filter(
        User.role == UserRole.HR,
        User.account_status == AccountStatus.PENDING_VERIFICATION,
    ).count()

    pending_students = db.query(User).filter(
        User.role == UserRole.STUDENT,
        User.account_status == AccountStatus.PENDING_VERIFICATION,
    ).count()

    # Account statistics
    active_users = db.query(User).filter(
        User.account_status == AccountStatus.ACTIVE,
        User.is_active.is_(True),
    ).count()

    rejected_users = db.query(User).filter(
        User.account_status == AccountStatus.REJECTED
    ).count()

    disabled_users = db.query(User).filter(
        User.account_status == AccountStatus.DISABLED
    ).count()

    return {
        "total_users": total_users,
        "total_tpos": total_tpos,
        "total_hrs": total_hrs,
        "total_students": total_students,

        "total_colleges": total_colleges,
        "pending_colleges": pending_colleges,
        "approved_colleges": approved_colleges,
        "colleges_requiring_corrections": colleges_requiring_corrections,

        "total_companies": total_companies,
        "pending_companies": pending_companies,
        "approved_companies": approved_companies,
        "companies_requiring_corrections": companies_requiring_corrections,

        "pending_tpos": pending_tpos,
        "pending_hrs": pending_hrs,
        "pending_students": pending_students,

        "active_users": active_users,
        "rejected_users": rejected_users,
        "disabled_users": disabled_users,
    }


# --------------------------------------------------
# 17. PLATFORM ADMIN DASHBOARD RECENT ACTIVITY
# --------------------------------------------------

@router.get("/dashboard/recent-activity")
def get_dashboard_recent_activity(
    db: Session = Depends(get_db),
    admin=Depends(allow_roles(UserRole.PLATFORM_ADMIN)),
):
    # Recent user registrations
    recent_users = (
        db.query(User)
        .filter(User.role != UserRole.PLATFORM_ADMIN)
        .order_by(User.created_at.desc())
        .limit(10)
        .all()
    )

    # Recent college registrations
    recent_colleges = (
        db.query(College)
        .order_by(College.created_at.desc())
        .limit(10)
        .all()
    )

    # Recent company registrations
    recent_companies = (
        db.query(Company)
        .order_by(Company.created_at.desc())
        .limit(10)
        .all()
    )

    return {
        "recent_users": [
            {
                "id": user.id,
                "full_name": user.full_name,
                "email": user.email,
                "role": user.role.value,
                "account_status": user.account_status.value,
                "created_at": user.created_at,
            }
            for user in recent_users
        ],

        "recent_colleges": [
            {
                "id": college.id,
                "college_name": college.college_name,
                "city": college.city,
                "state": college.state,
                "status": college.status.value,
                "created_at": college.created_at,
            }
            for college in recent_colleges
        ],

        "recent_companies": [
            {
                "id": company.id,
                "company_name": company.company_name,
                "industry": company.industry,
                "country": company.country,
                "status": company.status.value,
                "created_at": company.created_at,
            }
            for company in recent_companies
        ],
    }
# --------------------------------------------------
# PLATFORM ADMIN SETTINGS
# --------------------------------------------------

@router.get("/profile")
def get_admin_profile(
    admin: User = Depends(allow_roles(UserRole.PLATFORM_ADMIN)),
):
    return {
        "id": admin.id,
        "full_name": admin.full_name,
        "email": admin.email,
        "phone": admin.phone,
        "role": admin.role.value,
        "created_at": admin.created_at,
    }


@router.patch("/profile")
def update_admin_profile(
    request: AdminProfileUpdateRequest,
    db: Session = Depends(get_db),
    admin: User = Depends(allow_roles(UserRole.PLATFORM_ADMIN)),
):
    updates = request.model_dump(exclude_unset=True)

    if not updates:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide at least one field to update",
        )

    if "full_name" in updates:
        if updates["full_name"] is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Full name cannot be empty",
            )

        full_name = updates["full_name"].strip()

        if len(full_name) < 2:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Full name must contain at least 2 characters",
            )

        admin.full_name = full_name

    if "phone" in updates:
        phone = updates["phone"]
        admin.phone = phone.strip() if phone and phone.strip() else None

    db.commit()
    db.refresh(admin)

    return {
        "message": "Admin profile updated successfully",
        "profile": {
            "id": admin.id,
            "full_name": admin.full_name,
            "email": admin.email,
            "phone": admin.phone,
            "role": admin.role.value,
        },
    }


@router.post("/change-password")
def change_admin_password(
    request: AdminChangePasswordRequest,
    db: Session = Depends(get_db),
    admin: User = Depends(allow_roles(UserRole.PLATFORM_ADMIN)),
):
    if not verify_password(
        request.current_password,
        admin.password_hash,
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect",
        )

    if request.current_password == request.new_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be different from current password",
        )

    admin.password_hash = hash_password(request.new_password)

    # Invalidate existing access tokens.
    admin.token_version += 1

    db.commit()

    return {
        "message": "Password changed successfully. Please log in again."
    }


# --------------------------------------------------
# STUDENT MANAGEMENT
# --------------------------------------------------

@router.get("/students")
def get_students(
    page: int = 1,
    limit: int = 10,
    search: str | None = None,
    account_status: AccountStatus | None = None,
    db: Session = Depends(get_db),
    admin=Depends(allow_roles(UserRole.PLATFORM_ADMIN)),
):
    if page < 1 or limit < 1 or limit > 100:
        raise HTTPException(
            status_code=400,
            detail="Invalid pagination values",
        )

    query = db.query(User).filter(
        User.role == UserRole.STUDENT
    )

    if search:
        search_term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                User.full_name.ilike(search_term),
                User.email.ilike(search_term),
                User.phone.ilike(search_term),
            )
        )

    if account_status:
        query = query.filter(
            User.account_status == account_status
        )

    total = query.count()

    students = (
        query
        .order_by(User.created_at.desc())
        .offset((page - 1) * limit)
        .limit(limit)
        .all()
    )

    return {
        "total": total,
        "page": page,
        "limit": limit,
        "total_pages": (total + limit - 1) // limit,
        "students": [
            {
                "id": student.id,
                "full_name": student.full_name,
                "email": student.email,
                "phone": student.phone,
                "account_status": student.account_status.value,
                "email_verified": student.email_verified,
                "is_active": student.is_active,
                "created_at": student.created_at,
            }
            for student in students
        ],
    }


@router.get("/students/{student_id}")
def get_student_details(
    student_id: int,
    db: Session = Depends(get_db),
    admin=Depends(allow_roles(UserRole.PLATFORM_ADMIN)),
):
    student = (
        db.query(User)
        .filter(
            User.id == student_id,
            User.role == UserRole.STUDENT,
        )
        .first()
    )

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student not found",
        )

    return {
        "id": student.id,
        "full_name": student.full_name,
        "email": student.email,
        "phone": student.phone,
        "role": student.role.value,
        "account_status": student.account_status.value,
        "email_verified": student.email_verified,
        "is_active": student.is_active,
        "created_at": student.created_at,
        "updated_at": student.updated_at,
    }


@router.patch("/students/{student_id}/status")
def update_student_status(
    student_id: int,
    request: StudentStatusUpdateRequest,
    db: Session = Depends(get_db),
    admin=Depends(allow_roles(UserRole.PLATFORM_ADMIN)),
):
    try:
        new_status = AccountStatus(request.account_status.upper())
    except ValueError:
        raise HTTPException(
            status_code=400,
            detail="Invalid account status",
        )

    allowed_statuses = {
        AccountStatus.ACTIVE,
        AccountStatus.SUSPENDED,
        AccountStatus.DISABLED,
    }

    if new_status not in allowed_statuses:
        raise HTTPException(
            status_code=400,
            detail="Allowed statuses: ACTIVE, SUSPENDED, DISABLED",
        )

    student = (
        db.query(User)
        .filter(
            User.id == student_id,
            User.role == UserRole.STUDENT,
        )
        .first()
    )

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student not found",
        )

    if student.account_status != new_status:
        student.account_status = new_status
        student.is_active = (
            new_status == AccountStatus.ACTIVE
        )
        student.token_version += 1

        db.commit()
        db.refresh(student)

    return {
        "message": "Student account status updated successfully",
        "student_id": student.id,
        "account_status": student.account_status.value,
        "is_active": student.is_active,
    }


# --------------------------------------------------
# PLATFORM SETTINGS
# --------------------------------------------------

def get_or_create_platform_settings(db: Session):
    settings = (
        db.query(PlatformSetting)
        .filter(PlatformSetting.id == 1)
        .first()
    )

    if not settings:
        settings = PlatformSetting(id=1)
        db.add(settings)
        db.commit()
        db.refresh(settings)

    return settings


def format_platform_settings(settings: PlatformSetting):
    return {
        "id": settings.id,
        "platform_name": settings.platform_name,
        "support_email": settings.support_email,
        "support_phone": settings.support_phone,
        "website_url": settings.website_url,

        "student_registration_enabled": settings.student_registration_enabled,
        "tpo_registration_enabled": settings.tpo_registration_enabled,
        "hr_registration_enabled": settings.hr_registration_enabled,

        "require_email_verification": settings.require_email_verification,
        "require_student_approval": settings.require_student_approval,
        "require_tpo_hr_approval": settings.require_tpo_hr_approval,

        "minimum_password_length": settings.minimum_password_length,
        "access_token_expiry_minutes": settings.access_token_expiry_minutes,
        "refresh_token_expiry_days": settings.refresh_token_expiry_days,

        "email_notifications_enabled": settings.email_notifications_enabled,
        "in_app_notifications_enabled": settings.in_app_notifications_enabled,

        "maintenance_mode": settings.maintenance_mode,
        "maintenance_message": settings.maintenance_message,

        "updated_at": settings.updated_at,
    }


@router.get("/settings")
def get_platform_settings(
    db: Session = Depends(get_db),
    admin=Depends(allow_roles(UserRole.PLATFORM_ADMIN)),
):
    settings = get_or_create_platform_settings(db)

    return format_platform_settings(settings)


@router.patch("/settings")
def update_platform_settings(
    request: PlatformSettingsUpdateRequest,
    db: Session = Depends(get_db),
    admin=Depends(allow_roles(UserRole.PLATFORM_ADMIN)),
):
    update_data = request.model_dump(exclude_unset=True)

    if not update_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide at least one setting to update",
        )

    settings = get_or_create_platform_settings(db)

    for field, value in update_data.items():
        setattr(settings, field, value)

    db.commit()
    db.refresh(settings)

    return {
        "message": "Platform settings updated successfully",
        "settings": format_platform_settings(settings),
    }

