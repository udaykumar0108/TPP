from datetime import datetime
from typing import Annotated, Literal
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel
from sqlalchemy import func, or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth import require_roles
from app.database import get_db
from app.models import (
    Application,
    College,
    Job,
    Role,
    Student,
    StudentProfile,
    StudentProfileDetails,
    StudentRosterDetails,
    TPOProfile,
    User,
    UserRole,
)


router = APIRouter(prefix="/api/students", tags=["TPO student roster"])
Db = Annotated[Session, Depends(get_db)]
TPOUser = Annotated[User, Depends(require_roles(Role.TPO))]


class StudentRosterWrite(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    email: str = Field(min_length=3, max_length=255)
    department: str = Field(min_length=1, max_length=150)
    year: str = Field(min_length=1, max_length=20)
    phone: str = Field(min_length=1, max_length=30)
    status: Literal["Active", "Inactive"] = "Active"


class StudentRosterRead(BaseModel):
    id: int
    name: str
    email: str
    department: str
    year: str
    phone: str
    status: str


class StudentProfileRead(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    id: int
    full_name: str
    email: str
    phone: str | None
    date_of_birth: str | None
    gender: str | None
    address: str | None
    college: str | None
    department: str | None
    graduation_year: str | None
    cgpa: str | None
    skills: str | None
    projects: str | None
    certifications: str | None
    internship: str | None
    backlog_count: int | None = None
    experience_years: float | None = None


class StudentApplicationRead(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    id: int
    job_id: int
    job_title: str | None
    company: str | None
    status: str
    applied_at: datetime


def _college_id(db: Session, user: User) -> int:
    profile = db.query(TPOProfile).filter_by(user_id=user.id).first()
    if profile is None:
        raise HTTPException(status_code=403, detail="TPO account has no assigned college")
    return profile.college_id


def _student(db: Session, student_id: int, college_id: int) -> Student:
    student = (
        db.query(Student)
        .filter(Student.id == student_id, Student.college_id == college_id)
        .first()
    )
    if student is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


def _student_read(db: Session, student: Student) -> StudentRosterRead:
    roster_details = db.get(StudentRosterDetails, student.id)
    return StudentRosterRead(
        id=student.id,
        name=student.full_name,
        email=student.email,
        department=student.branch or "",
        year=student.graduation_year or "",
        phone=student.phone or "",
        status=roster_details.status if roster_details else "Active",
    )


def _matching_student_user(db: Session, email: str) -> User | None:
    return (
        db.query(User)
        .filter(func.lower(User.email) == email.lower(), User.role == UserRole.STUDENT)
        .first()
    )


def _check_email_available(
    db: Session,
    email: str,
    college_id: int,
    *,
    current_student: Student | None = None,
) -> None:
    duplicate = db.query(Student).filter(func.lower(Student.email) == email.lower())
    if current_student is not None:
        duplicate = duplicate.filter(Student.id != current_student.id)
    if duplicate.first() is not None:
        raise HTTPException(status_code=409, detail="A student with this email already exists")

    matching_user = _matching_student_user(db, email)
    if matching_user is not None:
        profile = db.query(StudentProfile).filter_by(user_id=matching_user.id).first()
        if profile is not None and profile.college_id != college_id:
            raise HTTPException(
                status_code=409,
                detail="This student account belongs to a different college",
            )


@router.get("", response_model=list[StudentRosterRead])
def list_students(
    response: Response,
    db: Db,
    user: TPOUser,
    search: str | None = Query(default=None, min_length=1, max_length=150),
    branch: str | None = Query(default=None, min_length=1, max_length=150),
    graduation_year: str | None = Query(
        default=None, alias="graduationYear", min_length=1, max_length=20
    ),
    profile_status: Literal["Active", "Inactive"] | None = Query(
        default=None, alias="profileStatus"
    ),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, alias="pageSize", ge=1, le=100),
    sort_by: Literal["name", "email", "department", "graduationYear", "status", "id"] = Query(
        default="name", alias="sortBy"
    ),
    sort_order: Literal["asc", "desc"] = Query(default="asc", alias="sortOrder"),
) -> list[StudentRosterRead]:
    college_id = _college_id(db, user)
    query = (
        db.query(Student, StudentRosterDetails.status)
        .outerjoin(StudentRosterDetails, StudentRosterDetails.student_id == Student.id)
        .filter(Student.college_id == college_id)
    )
    if search:
        term = f"%{search.strip()}%"
        search_filters = [Student.full_name.ilike(term), Student.email.ilike(term)]
        if search.strip().isdecimal():
            search_filters.append(Student.id == int(search.strip()))
        query = query.filter(or_(*search_filters))
    if branch:
        query = query.filter(func.lower(Student.branch) == branch.strip().lower())
    if graduation_year:
        query = query.filter(Student.graduation_year == graduation_year.strip())
    if profile_status:
        query = query.filter(
            func.coalesce(StudentRosterDetails.status, "Active") == profile_status
        )

    total = query.count()
    sort_columns = {
        "name": Student.full_name,
        "email": Student.email,
        "department": Student.branch,
        "graduationYear": Student.graduation_year,
        "status": StudentRosterDetails.status,
        "id": Student.id,
    }
    sort_column = sort_columns[sort_by]
    query = query.order_by(
        sort_column.desc() if sort_order == "desc" else sort_column.asc(),
        Student.id.asc(),
    )
    response.headers["X-Total-Count"] = str(total)
    response.headers["X-Page"] = str(page)
    response.headers["X-Page-Size"] = str(page_size)
    rows = query.offset((page - 1) * page_size).limit(page_size).all()
    return [
        StudentRosterRead(
            id=student.id,
            name=student.full_name,
            email=student.email,
            department=student.branch or "",
            year=student.graduation_year or "",
            phone=student.phone or "",
            status=roster_status or "Active",
        )
        for student, roster_status in rows
    ]


@router.post("", response_model=StudentRosterRead, status_code=status.HTTP_201_CREATED)
def create_student(payload: StudentRosterWrite, db: Db, user: TPOUser) -> StudentRosterRead:
    college_id = _college_id(db, user)
    email = payload.email.strip().lower()
    _check_email_available(db, email, college_id)
    linked_user = _matching_student_user(db, email)
    linked_profile = (
        db.query(StudentProfile)
        .filter_by(user_id=linked_user.id, college_id=college_id)
        .first()
        if linked_user is not None
        else None
    )
    student = Student(
        college_id=college_id,
        full_name=payload.name.strip(),
        roll_number=(
            linked_profile.roll_number
            if linked_profile and linked_profile.roll_number
            else f"TPO-{college_id}-{uuid4().hex[:12]}"
        ),
        email=email,
        phone=payload.phone.strip(),
        branch=payload.department.strip(),
        graduation_year=payload.year.strip(),
    )
    db.add(student)
    db.flush()
    db.add(StudentRosterDetails(student_id=student.id, status=payload.status))
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Unable to add this student to the roster") from None
    db.refresh(student)
    return _student_read(db, student)


@router.put("/{student_id:int}", response_model=StudentRosterRead)
def update_student(
    student_id: int, payload: StudentRosterWrite, db: Db, user: TPOUser
) -> StudentRosterRead:
    college_id = _college_id(db, user)
    student = _student(db, student_id, college_id)
    email = payload.email.strip().lower()
    _check_email_available(db, email, college_id, current_student=student)
    linked_user = _matching_student_user(db, student.email)
    target_user = _matching_student_user(db, email)
    if target_user is not None and linked_user is not None and target_user.id != linked_user.id:
        raise HTTPException(status_code=409, detail="This email belongs to another student account")

    student.full_name = payload.name.strip()
    student.email = email
    student.phone = payload.phone.strip()
    student.branch = payload.department.strip()
    student.graduation_year = payload.year.strip()
    roster_details = db.get(StudentRosterDetails, student.id)
    if roster_details is None:
        roster_details = StudentRosterDetails(student_id=student.id, status=payload.status)
        db.add(roster_details)
    else:
        roster_details.status = payload.status

    if linked_user is not None:
        linked_user.full_name = student.full_name
        linked_user.email = email
        linked_user.phone = student.phone
        linked_profile = db.query(StudentProfile).filter_by(user_id=linked_user.id).first()
        if linked_profile is not None:
            if linked_profile.college_id != college_id:
                raise HTTPException(
                    status_code=409,
                    detail="This student account belongs to a different college",
                )
            try:
                linked_profile.graduation_year = int(student.graduation_year)
            except ValueError:
                raise HTTPException(status_code=422, detail="Graduation year must be a number") from None
            linked_profile.branch = student.branch
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="A student with this email already exists") from None
    db.refresh(student)
    return _student_read(db, student)


@router.delete("/{student_id:int}", status_code=status.HTTP_204_NO_CONTENT)
def delete_student(student_id: int, db: Db, user: TPOUser) -> None:
    student = _student(db, student_id, _college_id(db, user))
    if db.query(Application).filter(Application.student_id == student.id).first() is not None:
        raise HTTPException(
            status_code=409,
            detail="This student has job applications and cannot be removed from the roster",
        )
    roster_details = db.get(StudentRosterDetails, student.id)
    if roster_details is not None:
        db.delete(roster_details)
    db.delete(student)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="This student is still referenced by other records") from None


@router.get("/{student_id:int}/profile", response_model=StudentProfileRead)
def get_student_profile(student_id: int, db: Db, user: TPOUser) -> dict[str, object]:
    college_id = _college_id(db, user)
    student = _student(db, student_id, college_id)
    linked_user = _matching_student_user(db, student.email)
    profile = (
        db.query(StudentProfile).filter_by(user_id=linked_user.id).first()
        if linked_user is not None
        else None
    )
    details_row = (
        db.get(StudentProfileDetails, linked_user.id) if linked_user is not None else None
    )
    details = details_row.details if details_row is not None else {}
    college = db.get(College, college_id)
    return {
        "id": student.id,
        "full_name": student.full_name,
        "email": student.email,
        "phone": student.phone,
        "date_of_birth": details.get("dateOfBirth"),
        "gender": details.get("gender"),
        "address": details.get("address"),
        "college": college.college_name if college is not None else None,
        "department": profile.branch if profile is not None else student.branch,
        "graduation_year": (
            str(profile.graduation_year) if profile is not None else student.graduation_year
        ),
        "cgpa": details.get("cgpa"),
        "skills": details.get("skills") or ", ".join(student.skills or []),
        "projects": details.get("projects"),
        "certifications": details.get("certifications"),
        "internship": details.get("internship"),
        "backlog_count": details.get("backlogCount"),
        "experience_years": details.get("experienceYears"),
    }


@router.get("/{student_id:int}/applications", response_model=list[StudentApplicationRead])
def list_student_applications(student_id: int, db: Db, user: TPOUser) -> list[StudentApplicationRead]:
    student = _student(db, student_id, _college_id(db, user))
    rows = (
        db.query(Application, Job)
        .join(Job, Application.job_id == Job.id)
        .filter(Application.student_id == student.id)
        .order_by(Application.applied_at.desc(), Application.id.desc())
        .all()
    )
    return [
        StudentApplicationRead(
            id=application.id,
            job_id=job.id,
            job_title=job.title,
            company=job.company_name,
            status=application.status,
            applied_at=application.applied_at,
        )
        for application, job in rows
    ]
