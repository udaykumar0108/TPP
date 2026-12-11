"""HR-owned company verification document storage."""

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy import func
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from backend.api.dependencies import get_company_verification_uploader, get_db
from backend.models import Company, User
from backend.private_storage import (
    MAX_VERIFICATION_DOCUMENT_SIZE,
    delete_private_file,
    store_private_upload,
)
from backend.schemas import AdminCompanyRead, CompanyRegistrationCreate

router = APIRouter(prefix="/api/companies", tags=["companies"])


@router.get("/me", response_model=AdminCompanyRead)
def get_my_company_verification_profile(
    db: Session = Depends(get_db),
    user: User = Depends(get_company_verification_uploader),
) -> Company:
    company = db.query(Company).filter(Company.id == user.company_id).first()
    if company is None:
        raise HTTPException(status_code=404, detail="No company is associated with this HR account")
    return company


@router.put("/me", response_model=AdminCompanyRead)
def update_my_company_verification_profile(
    details: CompanyRegistrationCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_company_verification_uploader),
) -> Company:
    company = db.query(Company).filter(Company.id == user.company_id).with_for_update().first()
    if company is None:
        raise HTTPException(status_code=404, detail="No company is associated with this HR account")

    company_name = " ".join(details.company_name.split())
    website = details.website.rstrip("/")
    duplicate = (
        db.query(Company.id)
        .filter(
            Company.id != company.id,
            func.lower(Company.company_name) == company_name.casefold(),
            func.lower(Company.website) == website.casefold(),
        )
        .first()
    )
    if duplicate:
        raise HTTPException(status_code=409, detail="Another company already uses this name and website")

    company.company_name = company_name
    company.website = website
    company.industry = details.industry
    company.recruitment_email = str(details.recruitment_email).lower()
    company.company_size = details.company_size
    company.headquarters = details.headquarters
    company.country = details.country
    if company.status == "Corrections Required":
        company.status = "Pending"
    try:
        db.commit()
        db.refresh(company)
    except SQLAlchemyError:
        db.rollback()
        raise
    return company


@router.put(
    "/me/verification-document",
    response_model=AdminCompanyRead,
    summary="Upload or replace the authenticated HR account's company verification PDF",
)
def upload_company_verification_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(get_company_verification_uploader),
):
    company = user.company
    if company is None:
        raise HTTPException(status_code=404, detail="No company is associated with this HR account")
    content = file.file.read(MAX_VERIFICATION_DOCUMENT_SIZE + 1)
    if len(content) > MAX_VERIFICATION_DOCUMENT_SIZE:
        raise HTTPException(status_code=413, detail="File exceeds the 10 MB size limit")
    try:
        stored = store_private_upload(
            content=content,
            file_name=file.filename,
            content_type=file.content_type,
            kind="company_verification",
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from None

    old_key = company.verification_document_storage_key
    company.verification_document_storage_key = stored.storage_key
    company.verification_document_file_name = stored.file_name
    company.verification_document_content_type = stored.content_type
    company.verification_document_size_bytes = stored.size_bytes
    try:
        db.commit()
        db.refresh(company)
    except SQLAlchemyError:
        db.rollback()
        delete_private_file(stored.storage_key)
        raise
    delete_private_file(old_key)
    return company
