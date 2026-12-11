
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.recruiter import Recruiter
from app.schemas.recruiter import (
    RecruiterCreate,
    RecruiterUpdate,
    RecruiterResponse
)
from app.core.dependencies import require_roles

router = APIRouter(
    prefix="/api/hr/recruiters",
    tags=["HR Recruiter Management"]
)


def get_company_id(current_user: User):
    if current_user.company_id is None:
        raise HTTPException(
            status_code=404,
            detail="No company is linked to this HR account"
        )
    return current_user.company_id


@router.post("/", response_model=RecruiterResponse, status_code=status.HTTP_201_CREATED)
def add_recruiter(
    recruiter_data: RecruiterCreate,
    current_user: User = Depends(require_roles("HR")),
    db: Session = Depends(get_db)
):
    company_id = get_company_id(current_user)

    existing = db.query(Recruiter).filter(
        Recruiter.company_id == company_id,
        Recruiter.email == recruiter_data.email
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="This recruiter email already exists"
        )

    recruiter = Recruiter(
        company_id=company_id,
        **recruiter_data.model_dump()
    )

    db.add(recruiter)
    db.commit()
    db.refresh(recruiter)

    return recruiter


@router.get("/", response_model=list[RecruiterResponse])
def list_recruiters(
    current_user: User = Depends(require_roles("HR")),
    db: Session = Depends(get_db)
):
    company_id = get_company_id(current_user)

    return db.query(Recruiter).filter(
        Recruiter.company_id == company_id
    ).order_by(Recruiter.id.desc()).all()


@router.get("/{recruiter_id}", response_model=RecruiterResponse)
def get_recruiter(
    recruiter_id: int,
    current_user: User = Depends(require_roles("HR")),
    db: Session = Depends(get_db)
):
    company_id = get_company_id(current_user)

    recruiter = db.query(Recruiter).filter(
        Recruiter.id == recruiter_id,
        Recruiter.company_id == company_id
    ).first()

    if recruiter is None:
        raise HTTPException(status_code=404, detail="Recruiter not found")

    return recruiter


@router.patch("/{recruiter_id}", response_model=RecruiterResponse)
def update_recruiter(
    recruiter_id: int,
    recruiter_data: RecruiterUpdate,
    current_user: User = Depends(require_roles("HR")),
    db: Session = Depends(get_db)
):
    company_id = get_company_id(current_user)

    recruiter = db.query(Recruiter).filter(
        Recruiter.id == recruiter_id,
        Recruiter.company_id == company_id
    ).first()

    if recruiter is None:
        raise HTTPException(status_code=404, detail="Recruiter not found")

    update_data = recruiter_data.model_dump(exclude_unset=True)

    if "email" in update_data and update_data["email"] != recruiter.email:
        duplicate = db.query(Recruiter).filter(
            Recruiter.company_id == company_id,
            Recruiter.email == update_data["email"],
            Recruiter.id != recruiter_id
        ).first()

        if duplicate:
            raise HTTPException(
                status_code=409,
                detail="This recruiter email already exists"
            )

    for field, value in update_data.items():
        setattr(recruiter, field, value)

    db.commit()
    db.refresh(recruiter)

    return recruiter


@router.patch("/{recruiter_id}/status", response_model=RecruiterResponse)
def update_recruiter_status(
    recruiter_id: int,
    is_active: bool,
    current_user: User = Depends(require_roles("HR")),
    db: Session = Depends(get_db)
):
    company_id = get_company_id(current_user)

    recruiter = db.query(Recruiter).filter(
        Recruiter.id == recruiter_id,
        Recruiter.company_id == company_id
    ).first()

    if recruiter is None:
        raise HTTPException(status_code=404, detail="Recruiter not found")

    recruiter.is_active = is_active

    db.commit()
    db.refresh(recruiter)

    return recruiter
