"""Platform-administrator dashboard, verification review, and settings."""

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from fastapi.responses import FileResponse
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from backend.api.dependencies import get_db, require_roles
from backend.auth_services import get_platform_settings
from backend.models import (
    College,
    Company,
    OrganizationVerificationHistory,
    PlatformSetting,
    Provider,
    Student,
    User,
)
from backend.private_storage import private_file_path
from backend.schemas import (
    AdminCompanyRead,
    AdminDashboardStats,
    CollegeRead,
    PlatformSettingsRead,
    PlatformSettingsUpdate,
    VerificationDecision,
    VerificationHistoryRead,
)

router = APIRouter(prefix="/api/admin", tags=["platform administration"])
admin_user = Depends(require_roles("PlatformAdmin"))


def _record_history(
    db: Session,
    *,
    admin: User,
    college_id: int | None,
    company_id: int | None,
    action: str,
    previous_status: str,
    new_status: str,
    notes: str | None,
) -> None:
    db.add(
        OrganizationVerificationHistory(
            college_id=college_id,
            company_id=company_id,
            admin_user_id=admin.id,
            action=action,
            previous_status=previous_status,
            new_status=new_status,
            notes=notes,
        )
    )


def _history(db: Session, *, college_id: int | None = None, company_id: int | None = None):
    query = (
        db.query(OrganizationVerificationHistory, User.full_name)
        .join(User, User.id == OrganizationVerificationHistory.admin_user_id)
    )
    if college_id is not None:
        query = query.filter(OrganizationVerificationHistory.college_id == college_id)
    else:
        query = query.filter(OrganizationVerificationHistory.company_id == company_id)
    return [
        VerificationHistoryRead(
            id=record.id,
            action=record.action,
            previous_status=record.previous_status,
            new_status=record.new_status,
            notes=record.notes,
            admin_user_id=record.admin_user_id,
            admin_name=admin_name,
            created_at=record.created_at,
        )
        for record, admin_name in query.order_by(
            OrganizationVerificationHistory.created_at.desc(),
            OrganizationVerificationHistory.id.desc(),
        ).all()
    ]


def _private_document_response(
    *, storage_key: str | None, file_name: str | None, content_type: str | None
) -> FileResponse:
    if not storage_key or not file_name or not content_type:
        raise HTTPException(status_code=404, detail="Verification document not found")
    try:
        path = private_file_path(storage_key)
    except ValueError:
        raise HTTPException(status_code=404, detail="Verification document not found") from None
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Verification document not found")
    response = FileResponse(
        path,
        media_type=content_type,
        filename=file_name,
        content_disposition_type="attachment",
    )
    response.headers["Cache-Control"] = "private, no-store"
    response.headers["X-Content-Type-Options"] = "nosniff"
    return response


@router.get("/dashboard/stats", response_model=AdminDashboardStats)
def dashboard_stats(
    db: Session = Depends(get_db),
    admin: User = admin_user,
) -> AdminDashboardStats:
    return AdminDashboardStats(
        total_users=db.query(func.count(User.id)).scalar() or 0,
        total_colleges=db.query(func.count(College.id)).scalar() or 0,
        pending_colleges=db.query(func.count(College.id))
        .filter(College.organization_verification_status.in_(("Pending", "Corrections Required")))
        .scalar()
        or 0,
        total_companies=db.query(func.count(Company.id)).scalar() or 0,
        pending_companies=db.query(func.count(Company.id))
        .filter(Company.status.in_(("Pending", "Corrections Required")))
        .scalar()
        or 0,
        total_providers=db.query(func.count(Provider.id)).scalar() or 0,
        pending_providers=db.query(func.count(Provider.id))
        .filter(Provider.status.in_(("PENDING", "NEEDS_CORRECTION")))
        .scalar()
        or 0,
        active_students=db.query(func.count(Student.id))
        .filter(Student.status == "Active")
        .scalar()
        or 0,
    )


@router.get("/colleges", response_model=list[CollegeRead])
def list_colleges(
    response: Response,
    search: str | None = Query(default=None, min_length=1, max_length=200),
    status_filter: str | None = Query(default=None, alias="status", pattern="^(Pending|Verified|Rejected|Corrections Required)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, alias="pageSize", ge=1, le=100),
    db: Session = Depends(get_db),
    admin: User = admin_user,
) -> list[College]:
    colleges = db.query(College)
    if search:
        term = f"%{search.strip()}%"
        colleges = colleges.filter(
            or_(
                College.college_name.ilike(term),
                College.college_code.ilike(term),
                College.city.ilike(term),
                College.state.ilike(term),
            )
        )
    if status_filter:
        colleges = colleges.filter(
            College.organization_verification_status == status_filter
        )
    total = colleges.count()
    response.headers["X-Total-Count"] = str(total)
    response.headers["X-Page"] = str(page)
    response.headers["X-Page-Size"] = str(page_size)
    return (
        colleges.order_by(College.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )


@router.get("/colleges/{college_id}")
def get_college(
    college_id: int,
    db: Session = Depends(get_db),
    admin: User = admin_user,
) -> dict[str, object]:
    college = db.query(College).filter(College.id == college_id).first()
    if college is None:
        raise HTTPException(status_code=404, detail="College not found")
    college_data = CollegeRead.model_validate(college).model_dump(by_alias=True)
    contacts = (
        db.query(User)
        .filter(User.college_id == college.id, User.role == "TPO")
        .order_by(User.id)
        .all()
    )
    college_data["tpoContacts"] = [
        {
            "id": user.id,
            "fullName": user.full_name,
            "email": user.email,
            "phone": user.phone,
            "designation": user.designation,
            "accountStatus": user.account_status,
            "isActive": user.is_active,
        }
        for user in contacts
    ]
    college_data["verificationHistory"] = _history(db, college_id=college.id)
    return college_data


@router.get("/colleges/{college_id}/verification-document")
def get_college_verification_document(
    college_id: int,
    db: Session = Depends(get_db),
    admin: User = admin_user,
) -> FileResponse:
    college = db.query(College).filter(College.id == college_id).first()
    if college is None:
        raise HTTPException(status_code=404, detail="College not found")
    return _private_document_response(
        storage_key=college.verification_document_storage_key,
        file_name=college.verification_document_file_name,
        content_type=college.verification_document_content_type,
    )


def _decide_college(
    *,
    college_id: int,
    admin: User,
    db: Session,
    action: str,
    new_status: str,
    notes: str | None,
) -> dict[str, object]:
    college = (
        db.query(College)
        .filter(College.id == college_id)
        .with_for_update()
        .first()
    )
    if college is None:
        raise HTTPException(status_code=404, detail="College not found")
    previous_status = college.organization_verification_status
    if previous_status not in {"Pending", "Corrections Required"}:
        raise HTTPException(status_code=409, detail="This college is not awaiting review")
    college.organization_verification_status = new_status
    college.identity_review_required = new_status != "Verified"
    tpo_users = (
        db.query(User)
        .filter(User.college_id == college.id, User.role == "TPO")
        .with_for_update()
        .all()
    )
    for user in tpo_users:
        if new_status == "Verified":
            if user.account_status == "PendingVerification" and user.email_verification_status == "Verified":
                user.account_status = "Active"
                user.is_active = True
        elif new_status == "Rejected":
            user.account_status = "Rejected"
            user.is_active = False
        else:
            user.is_active = True
            if user.email_verification_status == "Verified":
                user.account_status = "Active"
    _record_history(
        db,
        admin=admin,
        college_id=college.id,
        company_id=None,
        action=action,
        previous_status=previous_status,
        new_status=new_status,
        notes=notes,
    )
    db.commit()
    return {"message": f"College {action.lower()} successfully", "collegeId": college.id, "status": new_status}


@router.post("/colleges/{college_id}/approve")
def approve_college(
    college_id: int,
    db: Session = Depends(get_db),
    admin: User = admin_user,
) -> dict[str, object]:
    return _decide_college(
        college_id=college_id,
        admin=admin,
        db=db,
        action="Approved",
        new_status="Verified",
        notes=None,
    )


@router.post("/colleges/{college_id}/reject")
def reject_college(
    college_id: int,
    decision: VerificationDecision,
    db: Session = Depends(get_db),
    admin: User = admin_user,
) -> dict[str, object]:
    if not decision.notes:
        raise HTTPException(status_code=422, detail="Rejection notes are required")
    return _decide_college(
        college_id=college_id,
        admin=admin,
        db=db,
        action="Rejected",
        new_status="Rejected",
        notes=decision.notes,
    )


@router.post("/colleges/{college_id}/request-corrections")
def request_college_corrections(
    college_id: int,
    decision: VerificationDecision,
    db: Session = Depends(get_db),
    admin: User = admin_user,
) -> dict[str, object]:
    if not decision.notes:
        raise HTTPException(status_code=422, detail="Correction notes are required")
    return _decide_college(
        college_id=college_id,
        admin=admin,
        db=db,
        action="Corrections Required",
        new_status="Corrections Required",
        notes=decision.notes,
    )


@router.get("/companies", response_model=list[AdminCompanyRead])
def list_companies(
    response: Response,
    search: str | None = Query(default=None, min_length=1, max_length=200),
    status_filter: str | None = Query(default=None, alias="status", pattern="^(Pending|Verified|Rejected|Corrections Required)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, alias="pageSize", ge=1, le=100),
    db: Session = Depends(get_db),
    admin: User = admin_user,
) -> list[Company]:
    companies = db.query(Company)
    if search:
        term = f"%{search.strip()}%"
        companies = companies.filter(
            or_(
                Company.company_name.ilike(term),
                Company.industry.ilike(term),
                Company.headquarters.ilike(term),
                Company.country.ilike(term),
            )
        )
    if status_filter:
        companies = companies.filter(Company.status == status_filter)
    total = companies.count()
    response.headers["X-Total-Count"] = str(total)
    response.headers["X-Page"] = str(page)
    response.headers["X-Page-Size"] = str(page_size)
    return companies.order_by(Company.id.desc()).offset((page - 1) * page_size).limit(page_size).all()


@router.get("/companies/{company_id}")
def get_company(
    company_id: int,
    db: Session = Depends(get_db),
    admin: User = admin_user,
) -> dict[str, object]:
    company = db.query(Company).filter(Company.id == company_id).first()
    if company is None:
        raise HTTPException(status_code=404, detail="Company not found")
    company_data = AdminCompanyRead.model_validate(company).model_dump(by_alias=True)
    hr_users = (
        db.query(User)
        .filter(User.company_id == company.id, User.role == "HR")
        .order_by(User.id)
        .all()
    )
    company_data["hrContacts"] = [
        {
            "id": user.id,
            "fullName": user.full_name,
            "email": user.email,
            "phone": user.phone,
            "designation": user.designation,
            "accountStatus": user.account_status,
            "isActive": user.is_active,
        }
        for user in hr_users
    ]
    company_data["verificationHistory"] = _history(db, company_id=company.id)
    return company_data


@router.get("/companies/{company_id}/verification-document")
def get_company_verification_document(
    company_id: int,
    db: Session = Depends(get_db),
    admin: User = admin_user,
) -> FileResponse:
    company = db.query(Company).filter(Company.id == company_id).first()
    if company is None:
        raise HTTPException(status_code=404, detail="Company not found")
    return _private_document_response(
        storage_key=company.verification_document_storage_key,
        file_name=company.verification_document_file_name,
        content_type=company.verification_document_content_type,
    )


def _decide_company(
    *,
    company_id: int,
    admin: User,
    db: Session,
    action: str,
    new_status: str,
    notes: str | None,
) -> dict[str, object]:
    company = db.query(Company).filter(Company.id == company_id).with_for_update().first()
    if company is None:
        raise HTTPException(status_code=404, detail="Company not found")
    previous_status = company.status
    if previous_status not in {"Pending", "Corrections Required"}:
        raise HTTPException(status_code=409, detail="This company is not awaiting review")
    company.status = new_status
    hr_users = (
        db.query(User)
        .filter(User.company_id == company.id, User.role == "HR")
        .with_for_update()
        .all()
    )
    for user in hr_users:
        if new_status == "Verified":
            if user.account_status == "PendingVerification" and user.email_verification_status == "Verified":
                user.account_status = "Active"
                user.is_active = True
        elif new_status == "Rejected":
            user.account_status = "Rejected"
            user.is_active = False
        else:
            user.account_status = "PendingVerification"
            user.is_active = True
    _record_history(
        db,
        admin=admin,
        college_id=None,
        company_id=company.id,
        action=action,
        previous_status=previous_status,
        new_status=new_status,
        notes=notes,
    )
    db.commit()
    return {"message": f"Company {action.lower()} successfully", "companyId": company.id, "status": new_status}


@router.post("/companies/{company_id}/approve")
def approve_company(
    company_id: int,
    db: Session = Depends(get_db),
    admin: User = admin_user,
) -> dict[str, object]:
    return _decide_company(
        company_id=company_id,
        admin=admin,
        db=db,
        action="Approved",
        new_status="Verified",
        notes=None,
    )


@router.post("/companies/{company_id}/reject")
def reject_company(
    company_id: int,
    decision: VerificationDecision,
    db: Session = Depends(get_db),
    admin: User = admin_user,
) -> dict[str, object]:
    if not decision.notes:
        raise HTTPException(status_code=422, detail="Rejection notes are required")
    return _decide_company(
        company_id=company_id,
        admin=admin,
        db=db,
        action="Rejected",
        new_status="Rejected",
        notes=decision.notes,
    )


@router.post("/companies/{company_id}/request-corrections")
def request_company_corrections(
    company_id: int,
    decision: VerificationDecision,
    db: Session = Depends(get_db),
    admin: User = admin_user,
) -> dict[str, object]:
    if not decision.notes:
        raise HTTPException(status_code=422, detail="Correction notes are required")
    return _decide_company(
        company_id=company_id,
        admin=admin,
        db=db,
        action="Corrections Required",
        new_status="Corrections Required",
        notes=decision.notes,
    )


@router.get("/settings", response_model=PlatformSettingsRead)
def get_settings(
    db: Session = Depends(get_db),
    admin: User = admin_user,
) -> PlatformSetting:
    settings = get_platform_settings(db)
    db.commit()
    db.refresh(settings)
    return settings


@router.patch("/settings", response_model=PlatformSettingsRead)
def update_settings(
    changes: PlatformSettingsUpdate,
    db: Session = Depends(get_db),
    admin: User = admin_user,
) -> PlatformSetting:
    settings = get_platform_settings(db)
    updates = changes.model_dump(exclude_unset=True)
    nullable_fields = {
        "support_email",
        "support_phone",
        "website_url",
        "maintenance_message",
    }
    if any(value is None and key not in nullable_fields for key, value in updates.items()):
        raise HTTPException(
            status_code=422,
            detail="Non-nullable platform settings cannot be cleared",
        )
    for key, value in updates.items():
        setattr(settings, key, value)
    db.commit()
    db.refresh(settings)
    return settings
