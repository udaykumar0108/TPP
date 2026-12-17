from pathlib import Path
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session

from app.auth import require_roles
from app.database import get_db
from app.models import (
    College,
    CollegeProfileDetails,
    CollegeStatus,
    Role,
    TPOProfile,
    User,
)
from private_storage import (
    MAX_LOGO_SIZE,
    MAX_VERIFICATION_DOCUMENT_SIZE,
    delete_private_file,
    private_file_path,
    store_private_upload,
)


router = APIRouter(prefix="/api/colleges", tags=["TPO college profile"])
Db = Annotated[Session, Depends(get_db)]
TPOUser = Annotated[User, Depends(require_roles(Role.TPO))]


class CollegeProfileWrite(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    college_name: str = Field(min_length=1, max_length=255)
    college_code: str | None = Field(default=None, max_length=50)
    institution_email: str | None = Field(default=None, max_length=255)
    website: str | None = Field(default=None, max_length=255)
    college_type: str = Field(min_length=1, max_length=100)
    university: str = Field(min_length=1, max_length=255)
    address: str = Field(min_length=1, max_length=500)
    city: str = Field(min_length=1, max_length=100)
    state: str = Field(min_length=1, max_length=100)
    departments: str = Field(min_length=1, max_length=1000)
    graduation_years: str = Field(min_length=1, max_length=500)
    placement_contact: str = Field(min_length=1, max_length=150)
    placement_email: str = Field(min_length=1, max_length=255)
    placement_phone: str = Field(min_length=1, max_length=20)


class CollegeProfileRead(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    id: int
    college_name: str
    college_code: str | None
    institution_email: str | None
    website: str | None
    college_type: str | None
    university: str | None
    address: str | None
    city: str | None
    state: str | None
    departments: str
    graduation_years: str
    placement_contact: str | None
    placement_email: str | None
    placement_phone: str | None
    organization_verification_status: Literal["Pending", "Verified", "Rejected"]
    identity_review_required: bool
    logo_file_name: str | None
    verification_document_file_name: str | None


def _college_for_tpo(db: Session, user: User) -> College:
    profile = db.query(TPOProfile).filter_by(user_id=user.id).first()
    if profile is None:
        raise HTTPException(status_code=403, detail="TPO account has no assigned college")
    college = db.get(College, profile.college_id)
    if college is None:
        raise HTTPException(status_code=404, detail="College not found")
    return college


def _details(db: Session, college_id: int) -> CollegeProfileDetails:
    details = db.get(CollegeProfileDetails, college_id)
    if details is None:
        details = CollegeProfileDetails(college_id=college_id)
        db.add(details)
        db.flush()
    return details


def _college_response(db: Session, college: College) -> dict[str, object]:
    details = db.get(CollegeProfileDetails, college.id)
    verification_status = {
        CollegeStatus.APPROVED: "Verified",
        CollegeStatus.REJECTED: "Rejected",
    }.get(college.status, "Pending")
    return {
        "id": college.id,
        "college_name": college.college_name,
        "college_code": college.college_code,
        "institution_email": details.institution_email if details else None,
        "website": college.website,
        "college_type": college.college_type,
        "university": college.university_name,
        "address": college.address,
        "city": college.city,
        "state": college.state,
        "departments": ", ".join(college.departments or []),
        "graduation_years": ", ".join(str(year) for year in (college.graduation_years or [])),
        "placement_contact": details.placement_contact if details else None,
        "placement_email": college.placement_office_email,
        "placement_phone": college.placement_office_phone,
        "organization_verification_status": verification_status,
        "identity_review_required": college.status == CollegeStatus.CORRECTIONS_REQUIRED,
        "logo_file_name": details.logo_file_name if details else None,
        "verification_document_file_name": details.verification_file_name if details else None,
    }


@router.get("/me", response_model=CollegeProfileRead)
def get_my_college_profile(db: Db, user: TPOUser) -> dict[str, object]:
    return _college_response(db, _college_for_tpo(db, user))


@router.put("/{college_id}", response_model=CollegeProfileRead)
def update_college_profile(
    college_id: int, payload: CollegeProfileWrite, db: Db, user: TPOUser
) -> dict[str, object]:
    college = _college_for_tpo(db, user)
    if college.id != college_id:
        raise HTTPException(status_code=403, detail="You may only update your assigned college")
    details = _details(db, college.id)
    college.college_name = payload.college_name.strip()
    college.college_code = payload.college_code.strip() if payload.college_code else None
    college.website = payload.website.strip() if payload.website else None
    college.college_type = payload.college_type.strip()
    college.university_name = payload.university.strip()
    college.address = payload.address.strip()
    college.city = payload.city.strip()
    college.state = payload.state.strip()
    college.departments = [item.strip() for item in payload.departments.split(",") if item.strip()]
    college.graduation_years = [
        item.strip() for item in payload.graduation_years.split(",") if item.strip()
    ]
    college.placement_office_email = payload.placement_email.strip()
    college.placement_office_phone = payload.placement_phone.strip()
    details.institution_email = (
        payload.institution_email.strip() if payload.institution_email else None
    )
    details.placement_contact = payload.placement_contact.strip()
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="College code is already in use") from None
    db.refresh(college)
    return _college_response(db, college)


@router.put("/me/logo", response_model=CollegeProfileRead)
def upload_college_logo(
    db: Db, user: TPOUser, file: UploadFile = File(...)
) -> dict[str, object]:
    college = _college_for_tpo(db, user)
    content = file.file.read(MAX_LOGO_SIZE + 1)
    try:
        stored = store_private_upload(
            content=content,
            file_name=file.filename,
            content_type=file.content_type,
            kind="logo",
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from None
    details = _details(db, college.id)
    old_key = details.logo_storage_key
    details.logo_storage_key = stored.storage_key
    details.logo_file_name = stored.file_name
    details.logo_content_type = stored.content_type
    details.logo_size_bytes = stored.size_bytes
    try:
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        delete_private_file(stored.storage_key)
        raise
    delete_private_file(old_key)
    return _college_response(db, college)


@router.get("/me/logo")
def get_college_logo(db: Db, user: TPOUser) -> FileResponse:
    college = _college_for_tpo(db, user)
    details = db.get(CollegeProfileDetails, college.id)
    if details is None or not details.logo_storage_key:
        raise HTTPException(status_code=404, detail="College logo not found")
    try:
        path: Path = private_file_path(details.logo_storage_key)
    except ValueError:
        raise HTTPException(status_code=404, detail="College logo not found") from None
    if not path.is_file():
        raise HTTPException(status_code=404, detail="College logo not found")
    response = FileResponse(
        path,
        media_type=details.logo_content_type or "application/octet-stream",
        filename=details.logo_file_name or "college-logo",
        content_disposition_type="inline",
    )
    response.headers["Cache-Control"] = "private, no-store"
    response.headers["X-Content-Type-Options"] = "nosniff"
    return response


@router.put("/me/verification-document", response_model=CollegeProfileRead)
def upload_verification_document(
    db: Db, user: TPOUser, file: UploadFile = File(...)
) -> dict[str, object]:
    college = _college_for_tpo(db, user)
    content = file.file.read(MAX_VERIFICATION_DOCUMENT_SIZE + 1)
    try:
        stored = store_private_upload(
            content=content,
            file_name=file.filename,
            content_type=file.content_type,
            kind="verification",
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from None
    details = _details(db, college.id)
    old_key = details.verification_storage_key
    details.verification_storage_key = stored.storage_key
    details.verification_file_name = stored.file_name
    details.verification_content_type = stored.content_type
    details.verification_size_bytes = stored.size_bytes
    try:
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        delete_private_file(stored.storage_key)
        raise
    delete_private_file(old_key)
    return _college_response(db, college)


@router.get("/me/verification-document")
def download_verification_document(db: Db, user: TPOUser) -> FileResponse:
    college = _college_for_tpo(db, user)
    details = db.get(CollegeProfileDetails, college.id)
    if details is None or not details.verification_storage_key:
        raise HTTPException(status_code=404, detail="Verification document not found")
    try:
        path: Path = private_file_path(details.verification_storage_key)
    except ValueError:
        raise HTTPException(status_code=404, detail="Verification document not found") from None
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Verification document not found")
    response = FileResponse(
        path,
        media_type=details.verification_content_type or "application/pdf",
        filename=details.verification_file_name or "verification.pdf",
    )
    response.headers["Cache-Control"] = "private, no-store"
    response.headers["X-Content-Type-Options"] = "nosniff"
    return response
