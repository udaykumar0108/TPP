from pathlib import Path
from typing import Annotated

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import func
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.auth import require_roles
from app.database import get_db
from app.models import (
    College,
    CollegeStatus,
    Role,
    Student,
    StudentProfile,
    StudentProfileDetails,
    User,
)
from private_storage import (
    MAX_RESUME_SIZE,
    delete_private_file,
    private_file_path,
    store_private_upload,
)


router = APIRouter(prefix="/api/students/me", tags=["Student profile"])
Db = Annotated[Session, Depends(get_db)]
StudentUser = Annotated[User, Depends(require_roles(Role.STUDENT))]


class StudentProfileUpdate(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    full_name: str = Field(alias="fullName", min_length=1, max_length=150)
    email: str
    phone: str = Field(default="", max_length=30)
    date_of_birth: str | None = Field(default=None, alias="dateOfBirth")
    gender: str | None = None
    address: str | None = None
    college: str | None = None
    roll_number: str | None = Field(default=None, alias="rollNumber")
    department: str = ""
    graduation_year: str = Field(default="", alias="graduationYear")
    degree: str | None = None
    cgpa: str | None = None
    skills: str | None = None
    projects: str | None = None
    certifications: str | None = None
    internship: str | None = None


def _student(db: Session, user: User) -> Student | None:
    return db.query(Student).filter(func.lower(Student.email) == user.email.lower()).first()


def _profile(db: Session, user: User) -> StudentProfile | None:
    return db.query(StudentProfile).filter_by(user_id=user.id).first()


def _details(db: Session, user: User) -> StudentProfileDetails:
    row = db.get(StudentProfileDetails, user.id)
    if row is None:
        row = StudentProfileDetails(user_id=user.id, details={})
        db.add(row)
        db.flush()
    return row


def _college_name(db: Session, profile: StudentProfile | None) -> str | None:
    if profile is None:
        return None
    college = db.get(College, profile.college_id)
    return college.college_name if college else None


def _profile_response(db: Session, user: User) -> dict[str, object]:
    student = _student(db, user)
    profile = _profile(db, user)
    details_row = db.get(StudentProfileDetails, user.id)
    details = details_row.details if details_row else {}
    skills = details.get("skills")
    if skills is None and student is not None:
        skills = ", ".join(student.skills or [])
    return {
        "id": student.id if student else user.id,
        "fullName": user.full_name,
        "email": user.email,
        "phone": user.phone or (student.phone if student else "") or "",
        "dateOfBirth": details.get("dateOfBirth"),
        "gender": details.get("gender"),
        "address": details.get("address"),
        "college": _college_name(db, profile),
        "rollNumber": profile.roll_number if profile else None,
        "department": (profile.branch if profile else None) or (student.branch if student else "") or "",
        "graduationYear": (
            str(profile.graduation_year) if profile
            else (student.graduation_year if student else "")
        ),
        "degree": profile.degree if profile else details.get("degree"),
        "cgpa": details.get("cgpa"),
        "skills": skills or "",
        "projects": details.get("projects"),
        "certifications": details.get("certifications"),
        "internship": details.get("internship"),
        "resumeFileName": details_row.resume_file_name if details_row else None,
    }


@router.get("/profile")
def get_my_profile(db: Db, user: StudentUser) -> dict[str, object]:
    return _profile_response(db, user)


@router.put("/profile")
def update_my_profile(
    payload: StudentProfileUpdate, db: Db, user: StudentUser
) -> dict[str, object]:
    if payload.email.strip().lower() != user.email.lower():
        raise HTTPException(
            status_code=403,
            detail="Student profile email cannot be changed through this endpoint",
        )

    profile = _profile(db, user)
    college_name = payload.college.strip() if payload.college else ""
    if profile is not None:
        current_college = _college_name(db, profile)
        if college_name and current_college and college_name.casefold() != current_college.casefold():
            raise HTTPException(
                status_code=403,
                detail="College assignment can only be changed by TPO roster management",
            )
    elif college_name:
        college = (
            db.query(College)
            .filter(
                func.lower(College.college_name) == college_name.lower(),
                College.status == CollegeStatus.APPROVED,
            )
            .first()
        )
        if college is None:
            raise HTTPException(status_code=422, detail="Choose an approved college")
        try:
            graduation_year = int(payload.graduation_year)
        except ValueError:
            raise HTTPException(status_code=422, detail="Enter a valid graduation year") from None
        if not payload.department.strip() or not payload.roll_number or not payload.roll_number.strip():
            raise HTTPException(
                status_code=422,
                detail="Roll number and department are required to link your college profile",
            )
        profile = StudentProfile(
            user_id=user.id,
            college_id=college.id,
            roll_number=payload.roll_number.strip(),
            degree=payload.degree,
            branch=payload.department.strip(),
            graduation_year=graduation_year,
        )
        db.add(profile)
        db.flush()

    if profile is not None:
        profile.roll_number = payload.roll_number.strip() if payload.roll_number else profile.roll_number
        profile.degree = payload.degree
        if payload.department.strip():
            profile.branch = payload.department.strip()
        if payload.graduation_year.strip():
            try:
                profile.graduation_year = int(payload.graduation_year)
            except ValueError:
                raise HTTPException(status_code=422, detail="Enter a valid graduation year") from None

    user.full_name = payload.full_name.strip()
    user.phone = payload.phone.strip() or None

    student = _student(db, user)
    if student is None and profile is not None:
        if not profile.roll_number:
            raise HTTPException(status_code=422, detail="A roll number is required to create your student record")
        student = Student(
            college_id=profile.college_id,
            full_name=user.full_name,
            roll_number=profile.roll_number,
            email=user.email,
            phone=user.phone,
            branch=profile.branch,
            graduation_year=str(profile.graduation_year),
            skills=[],
        )
        db.add(student)
    if student is not None:
        student.full_name = user.full_name
        student.phone = user.phone
        if profile is not None:
            student.branch = profile.branch
            student.graduation_year = str(profile.graduation_year)
            student.roll_number = profile.roll_number or student.roll_number
        student.skills = [
            item.strip() for item in (payload.skills or "").split(",") if item.strip()
        ]

    details_row = _details(db, user)
    details_row.details = {
        "dateOfBirth": payload.date_of_birth,
        "gender": payload.gender,
        "address": payload.address,
        "degree": payload.degree,
        "cgpa": payload.cgpa,
        "skills": payload.skills or "",
        "projects": payload.projects,
        "certifications": payload.certifications,
        "internship": payload.internship,
    }
    db.commit()
    return _profile_response(db, user)


@router.put("/resume")
def upload_resume(
    db: Db,
    user: StudentUser,
    file: UploadFile = File(...),
) -> dict[str, object]:
    content = file.file.read(MAX_RESUME_SIZE + 1)
    if len(content) > MAX_RESUME_SIZE:
        raise HTTPException(status_code=413, detail="Resume exceeds the 5 MB size limit")
    try:
        stored = store_private_upload(
            content=content,
            file_name=file.filename,
            content_type=file.content_type,
            kind="resume",
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from None

    row = _details(db, user)
    old_key = row.resume_storage_key
    row.resume_storage_key = stored.storage_key
    row.resume_file_name = stored.file_name
    row.resume_content_type = stored.content_type
    row.resume_size_bytes = stored.size_bytes
    try:
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        delete_private_file(stored.storage_key)
        raise
    delete_private_file(old_key)
    return {
        "resumeFileName": stored.file_name,
        "resumeContentType": stored.content_type,
        "resumeSizeBytes": stored.size_bytes,
    }


@router.get("/resume")
def get_my_resume(db: Db, user: StudentUser) -> FileResponse:
    row = db.get(StudentProfileDetails, user.id)
    if row is None or not row.resume_storage_key:
        raise HTTPException(status_code=404, detail="Resume not found")
    try:
        path: Path = private_file_path(row.resume_storage_key)
    except ValueError:
        raise HTTPException(status_code=404, detail="Resume not found") from None
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Resume not found")
    response = FileResponse(
        path,
        media_type=row.resume_content_type or "application/pdf",
        filename=row.resume_file_name or "resume.pdf",
        content_disposition_type="inline",
    )
    response.headers["Cache-Control"] = "private, no-store"
    response.headers["X-Content-Type-Options"] = "nosniff"
    return response
