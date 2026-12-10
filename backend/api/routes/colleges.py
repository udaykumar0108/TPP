"""College registration, profile search, and placement contact management."""

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session

from backend.api.college_identity import ensure_unique_college_identity
from backend.api.dependencies import get_db, require_college_access, require_roles
from backend.models import College, User
from backend.private_storage import (
    MAX_LOGO_SIZE,
    MAX_VERIFICATION_DOCUMENT_SIZE,
    delete_private_file,
    private_file_path,
    store_private_upload,
)
from backend.schemas import (
    CollegeCreate,
    CollegeRead,
    PlacementContactRead,
    PlacementContactUpdate,
)

router = APIRouter(prefix="/api/colleges", tags=["colleges"])


def _my_college(db: Session, user: User) -> College:
    if user.college_id is None:
        raise HTTPException(status_code=404, detail="No college is assigned to this TPO account")
    college = db.query(College).filter(College.id == user.college_id).first()
    if college is None:
        raise HTTPException(status_code=404, detail="College not found")
    return college


def _private_file_response(
    *,
    storage_key: str | None,
    file_name: str | None,
    content_type: str | None,
) -> FileResponse:
    if not storage_key or not file_name or not content_type:
        raise HTTPException(status_code=404, detail="File not found")
    try:
        path = private_file_path(storage_key)
    except ValueError:
        raise HTTPException(status_code=404, detail="File not found") from None
    if not path.is_file():
        raise HTTPException(status_code=404, detail="File not found")
    response = FileResponse(
        path,
        media_type=content_type,
        filename=file_name,
        content_disposition_type="inline",
    )
    response.headers["Cache-Control"] = "private, no-store"
    response.headers["X-Content-Type-Options"] = "nosniff"
    return response


def _store_college_file(
    *,
    file: UploadFile,
    kind: str,
    college: College,
    db: Session,
) -> College:
    max_size = MAX_LOGO_SIZE if kind == "logo" else MAX_VERIFICATION_DOCUMENT_SIZE
    content = file.file.read(max_size + 1)
    if len(content) > max_size:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds the {max_size // (1024 * 1024)} MB size limit",
        )
    try:
        stored = store_private_upload(
            content=content,
            file_name=file.filename,
            content_type=file.content_type,
            kind=kind,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from None

    prefix = "logo" if kind == "logo" else "verification_document"
    old_key = getattr(college, f"{prefix}_storage_key")
    setattr(college, f"{prefix}_storage_key", stored.storage_key)
    setattr(college, f"{prefix}_file_name", stored.file_name)
    setattr(college, f"{prefix}_content_type", stored.content_type)
    setattr(college, f"{prefix}_size_bytes", stored.size_bytes)
    try:
        db.commit()
        db.refresh(college)
    except SQLAlchemyError:
        db.rollback()
        delete_private_file(stored.storage_key)
        raise
    delete_private_file(old_key)
    return college


@router.post(
    "",
    response_model=CollegeRead,
    status_code=status.HTTP_201_CREATED,
    summary="Register a college",
    description=(
        "Create a college profile. College name, type, address, city, and state "
        "are required; optional email and phone values are validated. A duplicate "
        "is rejected when normalized name/city/state, college code, or institution "
        "email matches an existing college."
    ),
    responses={409: {"description": "College identity already exists or conflicts."}},
)
def create_college(
    college_data: CollegeCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> College:
    if user.college_id is not None:
        raise HTTPException(
            status_code=409, detail="This TPO account already has an assigned college"
        )
    ensure_unique_college_identity(db, college_data)
    college = College(
        **college_data.model_dump(),
        organization_verification_status="Pending",
        identity_review_required=True,
    )
    db.add(college)
    db.flush()
    user.college_id = college.id
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409, detail="College information conflicts with existing data"
        ) from None
    db.refresh(college)
    return college


@router.get(
    "",
    response_model=list[CollegeRead],
    summary="List and filter colleges",
    description="Search by college name and filter by exact city, state, or type.",
)
def list_colleges(
    search: str | None = Query(default=None, min_length=1, max_length=200),
    city: str | None = Query(default=None, min_length=1, max_length=100),
    state: str | None = Query(default=None, min_length=1, max_length=100),
    college_type: str | None = Query(
        default=None, alias="collegeType", min_length=1, max_length=100
    ),
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> list[College]:
    colleges = db.query(College).filter(College.id == user.college_id)
    if search:
        colleges = colleges.filter(
            College.college_name.ilike(f"%{search.strip()}%")
        )
    if city:
        colleges = colleges.filter(
            func.lower(College.city) == city.strip().lower()
        )
    if state:
        colleges = colleges.filter(
            func.lower(College.state) == state.strip().lower()
        )
    if college_type:
        colleges = colleges.filter(
            func.lower(College.college_type) == college_type.strip().lower()
        )
    return colleges.order_by(College.college_name).all()


@router.get(
    "/me",
    response_model=CollegeRead,
    summary="Get the authenticated TPO's college profile",
    responses={404: {"description": "No college is assigned to this TPO account."}},
)
def get_my_college(
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> College:
    return _my_college(db, user)


@router.put(
    "/me/logo",
    response_model=CollegeRead,
    summary="Upload or replace the authenticated TPO college logo",
    responses={413: {"description": "Logo exceeds 2 MB."}},
)
def upload_my_college_logo(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> College:
    college = _my_college(db, user)
    return _store_college_file(file=file, kind="logo", college=college, db=db)


@router.get(
    "/me/logo",
    summary="Retrieve the authenticated TPO college logo",
    responses={404: {"description": "No logo is stored."}},
)
def get_my_college_logo(
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> FileResponse:
    college = _my_college(db, user)
    return _private_file_response(
        storage_key=college.logo_storage_key,
        file_name=college.logo_file_name,
        content_type=college.logo_content_type,
    )


@router.put(
    "/me/verification-document",
    response_model=CollegeRead,
    summary="Upload or replace a private college verification PDF",
    responses={413: {"description": "Document exceeds 10 MB."}},
)
def upload_my_verification_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> College:
    college = _my_college(db, user)
    return _store_college_file(
        file=file, kind="verification", college=college, db=db
    )


@router.get(
    "/me/verification-document",
    summary="Retrieve the authenticated TPO's private verification PDF",
    responses={404: {"description": "No document is stored."}},
)
def get_my_verification_document(
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> FileResponse:
    college = _my_college(db, user)
    return _private_file_response(
        storage_key=college.verification_document_storage_key,
        file_name=college.verification_document_file_name,
        content_type=college.verification_document_content_type,
    )


@router.get(
    "/{college_id}/placement-contact",
    response_model=PlacementContactRead,
    summary="Get a college's placement contact",
    responses={404: {"description": "College ID does not exist."}},
)
def get_placement_contact(
    college_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> PlacementContactRead:
    college = db.query(College).filter(College.id == college_id).first()
    if college is None:
        raise HTTPException(status_code=404, detail="College not found")
    require_college_access(user, college.id)
    return PlacementContactRead(
        college_id=college.id,
        placement_contact=college.placement_contact,
        placement_email=college.placement_email,
        placement_phone=college.placement_phone,
    )


@router.patch(
    "/{college_id}/placement-contact",
    response_model=PlacementContactRead,
    summary="Update a college's placement contact",
    description=(
        "Send only the contact fields to change. Omitted values remain untouched; "
        "send null to clear a field."
    ),
    responses={404: {"description": "College ID does not exist."}},
)
def update_placement_contact(
    college_id: int,
    contact_data: PlacementContactUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> PlacementContactRead:
    college = db.query(College).filter(College.id == college_id).first()
    if college is None:
        raise HTTPException(status_code=404, detail="College not found")
    require_college_access(user, college.id)

    for field, value in contact_data.model_dump(exclude_unset=True).items():
        setattr(college, field, value)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409, detail="Placement contact conflicts with existing data"
        ) from None
    db.refresh(college)
    return PlacementContactRead(
        college_id=college.id,
        placement_contact=college.placement_contact,
        placement_email=college.placement_email,
        placement_phone=college.placement_phone,
    )


@router.get(
    "/{college_id}",
    response_model=CollegeRead,
    summary="Get a college profile",
    responses={404: {"description": "College ID does not exist."}},
)
def get_college(
    college_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> College:
    college = db.query(College).filter(College.id == college_id).first()
    if college is None:
        raise HTTPException(status_code=404, detail="College not found")
    require_college_access(user, college.id)
    return college


@router.put(
    "/{college_id}",
    response_model=CollegeRead,
    summary="Replace a college profile",
    responses={404: {"description": "College ID does not exist."}},
)
def update_college(
    college_id: int,
    college_data: CollegeCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> College:
    college = db.query(College).filter(College.id == college_id).first()
    if college is None:
        raise HTTPException(status_code=404, detail="College not found")
    require_college_access(user, college.id)

    updates = college_data.model_dump()
    corrections_resubmitted = (
        college.organization_verification_status == "Corrections Required"
    )
    sensitive_identity_fields = ("college_name", "college_code", "institution_email")
    identity_changed = any(
        (
            " ".join((getattr(college, field) or "").split()).lower()
            != " ".join((updates[field] or "").split()).lower()
        )
        for field in sensitive_identity_fields
    )
    if identity_changed:
        ensure_unique_college_identity(
            db, college_data, exclude_college_id=college.id
        )
        college.organization_verification_status = "Pending"
        college.identity_review_required = True
    elif college.organization_verification_status == "Corrections Required":
        college.organization_verification_status = "Pending"
        college.identity_review_required = True
    if (
        corrections_resubmitted
        and user.account_status == "PendingVerification"
        and user.email_verification_status == "Verified"
    ):
        user.account_status = "Active"
        user.is_active = True

    for field, value in updates.items():
        setattr(college, field, value)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409, detail="College information conflicts with existing data"
        ) from None
    db.refresh(college)
    return college


@router.delete(
    "/{college_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a college",
    responses={
        404: {"description": "College ID does not exist."},
        409: {"description": "Other records still reference this college."},
    },
)
def delete_college(
    college_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> None:
    college = db.query(College).filter(College.id == college_id).first()
    if college is None:
        raise HTTPException(status_code=404, detail="College not found")
    require_college_access(user, college.id)
    db.delete(college)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="College cannot be deleted while other records reference it",
        ) from None
