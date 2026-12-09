"""College registration, profile search, and placement contact management."""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from backend.api.dependencies import get_db
from backend.models import College
from backend.schemas import (
    CollegeCreate,
    CollegeRead,
    PlacementContactRead,
    PlacementContactUpdate,
)

router = APIRouter(prefix="/api/colleges", tags=["colleges"])


@router.post(
    "",
    response_model=CollegeRead,
    status_code=status.HTTP_201_CREATED,
    summary="Register a college",
    description=(
        "Create a college profile. College name, type, address, city, and state "
        "are required; optional email and phone values are validated."
    ),
)
def create_college(
    college_data: CollegeCreate, db: Session = Depends(get_db)
) -> College:
    college = College(**college_data.model_dump())
    db.add(college)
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
) -> list[College]:
    colleges = db.query(College)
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
    "/{college_id}/placement-contact",
    response_model=PlacementContactRead,
    summary="Get a college's placement contact",
    responses={404: {"description": "College ID does not exist."}},
)
def get_placement_contact(
    college_id: int, db: Session = Depends(get_db)
) -> PlacementContactRead:
    college = db.query(College).filter(College.id == college_id).first()
    if college is None:
        raise HTTPException(status_code=404, detail="College not found")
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
) -> PlacementContactRead:
    college = db.query(College).filter(College.id == college_id).first()
    if college is None:
        raise HTTPException(status_code=404, detail="College not found")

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
def get_college(college_id: int, db: Session = Depends(get_db)) -> College:
    college = db.query(College).filter(College.id == college_id).first()
    if college is None:
        raise HTTPException(status_code=404, detail="College not found")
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
) -> College:
    college = db.query(College).filter(College.id == college_id).first()
    if college is None:
        raise HTTPException(status_code=404, detail="College not found")

    for field, value in college_data.model_dump().items():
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
def delete_college(college_id: int, db: Session = Depends(get_db)) -> None:
    college = db.query(College).filter(College.id == college_id).first()
    if college is None:
        raise HTTPException(status_code=404, detail="College not found")
    db.delete(college)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="College cannot be deleted while other records reference it",
        ) from None
