
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.company import Company
from app.models.hr_profile import HRProfile
from app.models.user import User
from app.schemas.company import CompanyUpdate, CompanyResponse
from app.core.dependencies import require_roles
from app.services.document_service import (
    delete_verification_document,
    save_verification_document,
)

router = APIRouter(
    prefix="/api/hr/company",
    tags=["HR Company Profile"]
)


def _company_response(company: Company, current_user: User, profile: HRProfile) -> dict:
    status_value = company.status.value if hasattr(company.status, "value") else str(company.status)
    return {
        "id": company.id,
        "company_name": company.company_name,
        "website": company.website,
        "industry": company.industry,
        "company_size": company.company_size,
        "headquarters": company.headquarters,
        "country": company.country,
        "hr_contact_name": current_user.full_name,
        "hr_designation": profile.designation,
        "hr_contact_email": profile.recruitment_email or current_user.email,
        "hr_contact_phone": current_user.phone,
        "verification_status": status_value,
        "has_verification_document": bool(company.verification_document),
        "created_at": company.created_at,
        "updated_at": company.updated_at,
    }


def _get_company_and_profile(db: Session, current_user: User) -> tuple[Company, HRProfile]:
    profile = (
        db.query(HRProfile)
        .filter(HRProfile.user_id == current_user.id)
        .first()
    )
    if profile is None:
        raise HTTPException(
            status_code=404,
            detail="No company is linked to this HR account",
        )

    company = db.query(Company).filter(Company.id == profile.company_id).first()
    if company is None:
        raise HTTPException(status_code=404, detail="Company profile not found")
    return company, profile


@router.get("/", response_model=CompanyResponse)
def get_my_company(
    current_user: User = Depends(require_roles("HR")),
    db: Session = Depends(get_db)
):
    company, profile = _get_company_and_profile(db, current_user)
    return _company_response(company, current_user, profile)


@router.patch("/", response_model=CompanyResponse)
def update_my_company(
    company_data: CompanyUpdate,
    current_user: User = Depends(require_roles("HR")),
    db: Session = Depends(get_db)
):
    company, profile = _get_company_and_profile(db, current_user)

    update_data = company_data.model_dump(
        exclude_unset=True,
        exclude_none=True
    )

    company_fields = {
        "company_name",
        "website",
        "industry",
        "company_size",
        "headquarters",
        "country",
    }
    profile_fields = {
        "hr_contact_name": "full_name",
        "hr_designation": "designation",
        "hr_contact_email": "recruitment_email",
        "hr_contact_phone": "phone",
    }

    for field in company_fields.intersection(update_data):
        setattr(company, field, update_data[field])

    for field, model_field in profile_fields.items():
        if field in update_data:
            value = update_data[field]
            if isinstance(value, str):
                value = value.strip()
            if field == "hr_contact_phone" and not value:
                value = None
            if model_field in {"full_name", "phone"}:
                setattr(current_user, model_field, value)
            else:
                setattr(profile, model_field, value)

    db.commit()
    db.refresh(company)
    db.refresh(current_user)
    db.refresh(profile)

    return _company_response(company, current_user, profile)


@router.put("/verification-document", response_model=CompanyResponse)
def upload_verification_document(
    verification_document: UploadFile = File(...),
    current_user: User = Depends(require_roles("HR")),
    db: Session = Depends(get_db),
):
    if verification_document.content_type != "application/pdf":
        raise HTTPException(
            status_code=400,
            detail="Company verification document must be a PDF",
        )

    company, profile = _get_company_and_profile(db, current_user)
    document_path = save_verification_document(
        verification_document,
        "companies",
    )
    previous_path = company.verification_document
    company.verification_document = document_path

    try:
        db.commit()
    except Exception:
        db.rollback()
        delete_verification_document(document_path)
        raise

    if previous_path and previous_path != document_path:
        delete_verification_document(previous_path)

    db.refresh(company)
    return _company_response(company, current_user, profile)
