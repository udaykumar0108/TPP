from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel
from sqlalchemy.orm import Session

from app.auth import require_roles
from app.database import get_db
from app.models import Application, Job, Placement, Role, Student, TPOProfile, User


router = APIRouter(prefix="/api/tpo/placements", tags=["TPO placements"])
Db = Annotated[Session, Depends(get_db)]
TPOUser = Annotated[User, Depends(require_roles(Role.TPO))]


class TPOPlacementRead(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    id: int
    student_name: str
    student_email: str
    department: str
    graduation_year: str
    job_title: str | None
    company: str | None
    applied_at: datetime


@router.get("", response_model=list[TPOPlacementRead])
def list_college_placements(
    db: Db,
    user: TPOUser,
    page_size: int = Query(default=100, alias="pageSize", ge=1, le=100),
) -> list[TPOPlacementRead]:
    profile = db.query(TPOProfile).filter_by(user_id=user.id).first()
    if profile is None:
        raise HTTPException(status_code=403, detail="TPO account has no assigned college")

    rows = (
        db.query(Placement, Application, Student, Job)
        .join(Application, Placement.application_id == Application.id)
        .join(Student, Application.student_id == Student.id)
        .join(Job, Application.job_id == Job.id)
        .filter(Student.college_id == profile.college_id)
        .order_by(Placement.placed_at.desc(), Placement.id.desc())
        .limit(page_size)
        .all()
    )
    return [
        TPOPlacementRead(
            id=placement.id,
            student_name=student.full_name,
            student_email=student.email,
            department=student.branch or "",
            graduation_year=student.graduation_year or "",
            job_title=job.title,
            company=job.company_name,
            applied_at=application.applied_at,
        )
        for placement, application, student, job in rows
    ]
