from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.dependencies import require_roles
from app.database import get_db
from app.models.internship import Internship, InternshipApplication
from app.models.student import Student
from app.models.user import User
from app.schemas.internship import (
    InternshipCreate,
    InternshipUpdate,
    InternshipResponse,
    InternshipApplicationResponse,
    InternshipApplicationStatusUpdate,
)

router = APIRouter(
    prefix="/api/internships",
    tags=["Module 15 - Internship Management"],
)


def get_owned_internship(
    db: Session, internship_id: int, company_id: int
) -> Internship:
    internship = (
        db.query(Internship)
        .filter(
            Internship.id == internship_id,
            Internship.company_id == company_id
        )
        .first()
    )
    if internship is None:
        raise HTTPException(status_code=404, detail="Internship not found")
    return internship


def get_student_record(db: Session, user: User) -> Student:
    query = db.query(Student).filter(Student.email == user.email)

    if user.college_id is not None:
        query = query.filter(Student.college_id == user.college_id)

    student = query.first()
    if student is None:
        raise HTTPException(
            status_code=404,
            detail="No student profile is linked to this account"
        )
    return student


def application_response(
    application: InternshipApplication, student: Student
) -> dict:
    return {
        "id": application.id,
        "internship_id": application.internship_id,
        "student_id": application.student_id,
        "student_name": student.full_name,
        "student_email": student.email,
        "branch": student.branch,
        "status": application.status,
        "applied_at": application.applied_at,
    }


# HR: Create an internship draft
@router.post(
    "",
    response_model=InternshipResponse,
    status_code=201
)
def create_internship(
    data: InternshipCreate,
    current_user: User = Depends(require_roles("HR")),
    db: Session = Depends(get_db),
):
    if current_user.company_id is None:
        raise HTTPException(
            status_code=400,
            detail="No company is linked to this HR account"
        )

    internship = Internship(
        **data.model_dump(),
        company_id=current_user.company_id,
        status="DRAFT",
    )
    db.add(internship)
    db.commit()
    db.refresh(internship)
    return internship


# HR: List internships belonging to their company
@router.get("/manage", response_model=list[InternshipResponse])
def manage_internships(
    current_user: User = Depends(require_roles("HR")),
    db: Session = Depends(get_db),
):
    if current_user.company_id is None:
        raise HTTPException(status_code=400, detail="No company is linked")

    return (
        db.query(Internship)
        .filter(Internship.company_id == current_user.company_id)
        .order_by(Internship.created_at.desc())
        .all()
    )


# Students: Discover published internships
@router.get("", response_model=list[InternshipResponse])
def discover_internships(
    q: str | None = Query(default=None, max_length=150),
    domain: str | None = None,
    work_mode: str | None = None,
    location: str | None = None,
    db: Session = Depends(get_db),
):
    query = db.query(Internship).filter(
        Internship.status == "OPEN",
        Internship.application_deadline >= date.today(),
    )

    if q:
        search = f"%{q.strip()}%"
        query = query.filter(
            Internship.title.ilike(search)
            | Internship.organization.ilike(search)
            | Internship.description.ilike(search)
        )

    if domain:
        query = query.filter(Internship.domain.ilike(f"%{domain}%"))

    if work_mode:
        query = query.filter(Internship.work_mode.ilike(f"%{work_mode}%"))

    if location:
        query = query.filter(Internship.location.ilike(f"%{location}%"))

    return query.order_by(Internship.created_at.desc()).all()


# HR: Get one internship owned by their company
@router.get("/manage/{internship_id}", response_model=InternshipResponse)
def get_managed_internship(
    internship_id: int,
    current_user: User = Depends(require_roles("HR")),
    db: Session = Depends(get_db),
):
    if current_user.company_id is None:
        raise HTTPException(status_code=400, detail="No company is linked")
    return get_owned_internship(db, internship_id, current_user.company_id)


# Students: Get published internship details
@router.get("/{internship_id}", response_model=InternshipResponse)
def get_internship(
    internship_id: int,
    db: Session = Depends(get_db),
):
    internship = db.query(Internship).filter(
        Internship.id == internship_id,
        Internship.status == "OPEN",
        Internship.application_deadline >= date.today(),
    ).first()

    if internship is None:
        raise HTTPException(status_code=404, detail="Internship not available")
    return internship


# HR: Edit an internship draft
@router.patch("/{internship_id}", response_model=InternshipResponse)
def update_internship(
    internship_id: int,
    data: InternshipUpdate,
    current_user: User = Depends(require_roles("HR")),
    db: Session = Depends(get_db),
):
    if current_user.company_id is None:
        raise HTTPException(status_code=400, detail="No company is linked")

    internship = get_owned_internship(db, internship_id, current_user.company_id)

    if internship.status != "DRAFT":
        raise HTTPException(
            status_code=400,
            detail="Only draft internships can be edited"
        )

    changes = data.model_dump(exclude_unset=True)
    for field, value in changes.items():
        if value is None and field in {
            "title", "organization", "description", "domain",
            "duration", "work_mode", "location", "eligibility",
            "application_deadline", "application_method"
        }:
            raise HTTPException(status_code=422, detail=f"{field} cannot be null")
        setattr(internship, field, value)

    if internship.start_date and internship.end_date:
        if internship.end_date < internship.start_date:
            raise HTTPException(status_code=422, detail="End date cannot be before start date")

    if internship.application_method == "EXTERNAL" and not internship.external_application_url:
        raise HTTPException(status_code=422, detail="External application URL is required")

    db.commit()
    db.refresh(internship)
    return internship


# HR: Publish an internship
@router.post("/{internship_id}/publish", response_model=InternshipResponse)
def publish_internship(
    internship_id: int,
    current_user: User = Depends(require_roles("HR")),
    db: Session = Depends(get_db),
):
    if current_user.company_id is None:
        raise HTTPException(status_code=400, detail="No company is linked")

    internship = get_owned_internship(db, internship_id, current_user.company_id)

    if internship.status != "DRAFT":
        raise HTTPException(status_code=400, detail="Only draft internships can be published")

    if internship.application_deadline < date.today():
        raise HTTPException(status_code=400, detail="Application deadline has expired")

    if internship.application_method == "EXTERNAL" and not internship.external_application_url:
        raise HTTPException(status_code=400, detail="External application URL is required")

    internship.status = "OPEN"
    db.commit()
    db.refresh(internship)
    return internship


# HR: Close an internship
@router.post("/{internship_id}/close", response_model=InternshipResponse)
def close_internship(
    internship_id: int,
    current_user: User = Depends(require_roles("HR")),
    db: Session = Depends(get_db),
):
    if current_user.company_id is None:
        raise HTTPException(status_code=400, detail="No company is linked")

    internship = get_owned_internship(db, internship_id, current_user.company_id)

    if internship.status != "OPEN":
        raise HTTPException(status_code=400, detail="Only open internships can be closed")

    internship.status = "CLOSED"
    db.commit()
    db.refresh(internship)
    return internship


# Student: Apply internally
@router.post("/{internship_id}/apply", response_model=InternshipApplicationResponse, status_code=201)
def apply_for_internship(
    internship_id: int,
    current_user: User = Depends(require_roles("Student")),
    db: Session = Depends(get_db),
):
    student = get_student_record(db, current_user)

    internship = db.query(Internship).filter(
        Internship.id == internship_id,
        Internship.status == "OPEN",
        Internship.application_deadline >= date.today(),
    ).first()

    if internship is None:
        raise HTTPException(status_code=404, detail="Internship not available")

    if internship.application_method == "EXTERNAL":
        raise HTTPException(
            status_code=400,
            detail=f"Apply using the external application link: {internship.external_application_url}"
        )

    application = InternshipApplication(
        internship_id=internship.id,
        student_id=student.id,
        status="APPLIED",
    )
    db.add(application)

    try:
        db.commit()
        db.refresh(application)
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="You have already applied for this internship"
        ) from exc

    return application_response(application, student)


# Student: View their internship applications
@router.get("/applications/me", response_model=list[InternshipApplicationResponse])
def my_internship_applications(
    current_user: User = Depends(require_roles("Student")),
    db: Session = Depends(get_db),
):
    student = get_student_record(db, current_user)

    rows = (
        db.query(InternshipApplication, Student)
        .join(Student, InternshipApplication.student_id == Student.id)
        .filter(InternshipApplication.student_id == student.id)
        .order_by(InternshipApplication.applied_at.desc())
        .all()
    )

    return [application_response(application, applicant) for application, applicant in rows]


# HR: View applicants for an internship
@router.get("/{internship_id}/applications", response_model=list[InternshipApplicationResponse])
def internship_applicants(
    internship_id: int,
    current_user: User = Depends(require_roles("HR")),
    db: Session = Depends(get_db),
):
    if current_user.company_id is None:
        raise HTTPException(status_code=400, detail="No company is linked")

    get_owned_internship(db, internship_id, current_user.company_id)

    rows = (
        db.query(InternshipApplication, Student)
        .join(Student, InternshipApplication.student_id == Student.id)
        .filter(InternshipApplication.internship_id == internship_id)
        .order_by(InternshipApplication.applied_at.desc())
        .all()
    )

    return [application_response(application, student) for application, student in rows]


# HR: Update an internship application status
@router.patch("/applications/{application_id}/status", response_model=InternshipApplicationResponse)
def update_internship_application_status(
    application_id: int,
    data: InternshipApplicationStatusUpdate,
    current_user: User = Depends(require_roles("HR")),
    db: Session = Depends(get_db),
):
    if current_user.company_id is None:
        raise HTTPException(status_code=400, detail="No company is linked")

    row = (
        db.query(InternshipApplication, Student)
        .join(Student, InternshipApplication.student_id == Student.id)
        .join(Internship, InternshipApplication.internship_id == Internship.id)
        .filter(
            InternshipApplication.id == application_id,
            Internship.company_id == current_user.company_id,
        )
        .first()
    )

    if row is None:
        raise HTTPException(status_code=404, detail="Internship application not found")

    application, student = row
    application.status = data.status
    db.commit()
    db.refresh(application)

    return application_response(application, student)
