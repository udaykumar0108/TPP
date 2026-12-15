
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.college import College, CollegeStatus
from app.schemas.college import CollegeOptionResponse


router = APIRouter()


# Get all approved colleges for registration dropdowns
@router.get(
    "/approved",
    response_model=list[CollegeOptionResponse]
)
def get_approved_colleges(
    db: Session = Depends(get_db)
):
    colleges = (
        db.query(College)
        .filter(College.status == CollegeStatus.APPROVED)
        .order_by(College.college_name.asc())
        .all()
    )

    return colleges
