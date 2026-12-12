
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.company import Company
from app.models.user import User
from app.schemas.company import CompanyUpdate, CompanyResponse
from app.core.dependencies import require_roles

router = APIRouter(
    prefix="/api/hr/company",
    tags=["HR Company Profile"]
)


@router.get("/", response_model=CompanyResponse)
def get_my_company(
    current_user: User = Depends(require_roles("HR")),
    db: Session = Depends(get_db)
):
    if current_user.company_id is None:
        raise HTTPException(
            status_code=404,
            detail="No company is linked to this HR account"
        )

    company = db.query(Company).filter(
        Company.id == current_user.company_id
    ).first()

    if company is None:
        raise HTTPException(
            status_code=404,
            detail="Company profile not found"
        )

    return company


@router.patch("/", response_model=CompanyResponse)
def update_my_company(
    company_data: CompanyUpdate,
    current_user: User = Depends(require_roles("HR")),
    db: Session = Depends(get_db)
):
    if current_user.company_id is None:
        raise HTTPException(
            status_code=404,
            detail="No company is linked to this HR account"
        )

    company = db.query(Company).filter(
        Company.id == current_user.company_id
    ).first()

    if company is None:
        raise HTTPException(
            status_code=404,
            detail="Company profile not found"
        )

    update_data = company_data.model_dump(
        exclude_unset=True,
        exclude_none=True
    )

    for field, value in update_data.items():
        setattr(company, field, value)

    db.commit()
    db.refresh(company)

    return company
