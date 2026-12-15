"""Student roster and profile routes used by TPO and student screens."""

from fastapi import APIRouter, Depends, File, HTTPException, Query, Response, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy import func, or_
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session
from typing import Literal

from backend.api.dependencies import (
    get_db,
    require_college_access,
    require_roles,
)
from backend.models import College, Student, User
from backend.private_storage import (
    MAX_RESUME_SIZE,
    delete_private_file,
    private_file_path,
    store_private_upload,
)
from backend.schemas import (
    StudentCreate,
    StudentProfileRead,
    StudentProfileUpdate,
    StudentRead,
)

router = APIRouter(prefix="/api/students", tags=["students"])


def _authorize_student(user: User, student: Student) -> None:
    if user.role == "Student":
        if student.email.lower() != user.email.lower():
            raise HTTPException(
                status_code=403,
                detail="You may only access your own student record",
            )
    elif user.role == "TPO":
        require_college_access(user, student.college_id)
    else:
        raise HTTPException(status_code=403, detail="Student data access is not permitted")


def _student_values(student_data: StudentCreate) -> dict[str, object]:
    """Translate roster API names to the student table's column names."""
    values = student_data.model_dump()
    values["email"] = str(values["email"]).lower()
    values["full_name"] = values.pop("name")
    values["graduation_year"] = values.pop("year")
    return values


def _profile_values(
    student: Student, db: Session
) -> dict[str, object]:
    """Return profile data with the college name expected by the form."""
    college = (
        db.query(College).filter(College.id == student.college_id).first()
        if student.college_id is not None
        else None
    )
    return {
        "id": student.id,
        "full_name": student.full_name,
        "email": student.email,
        "phone": student.phone,
        "date_of_birth": student.date_of_birth,
        "gender": student.gender,
        "address": student.address,
        "college": college.college_name if college else None,
        "department": student.department,
        "graduation_year": student.graduation_year,
        "cgpa": student.cgpa,
        "skills": student.skills,
        "projects": student.projects,
        "certifications": student.certifications,
        "internship": student.internship,
        "backlog_count": student.backlog_count,
        "experience_years": student.experience_years,
        "resume_file_name": student.resume_file_name,
        "resume_content_type": student.resume_content_type,
        "resume_size_bytes": student.resume_size_bytes,
    }


@router.post("", response_model=StudentRead, status_code=status.HTTP_201_CREATED)
def create_student(
    student_data: StudentCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> Student:
    if user.college_id is None:
        raise HTTPException(status_code=403, detail="TPO account has no assigned college")
    student = Student(**_student_values(student_data), college_id=user.college_id)
    db.add(student)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409, detail="A student with this email already exists"
        ) from None
    db.refresh(student)
    return student


@router.get(
    "",
    response_model=list[StudentRead],
    summary="List students in the authenticated TPO's college",
    description=(
        "Optional `search`, `branch`, `graduationYear`, and `profileStatus` filters. "
        "Pass `page` or `pageSize` for pagination; the response remains an array and "
        "includes X-Total-Count, X-Page, and X-Page-Size headers."
    ),
)
def list_students(
    response: Response,
    search: str | None = Query(default=None, min_length=1, max_length=150),
    branch: str | None = Query(default=None, min_length=1, max_length=150),
    graduation_year: str | None = Query(
        default=None, alias="graduationYear", min_length=1, max_length=20
    ),
    profile_status: Literal["Active", "Inactive"] | None = Query(
        default=None, alias="profileStatus"
    ),
    page: int | None = Query(default=None, ge=1),
    page_size: int | None = Query(default=None, alias="pageSize", ge=1, le=100),
    sort_by: Literal["name", "email", "department", "graduationYear", "status", "id"] = Query(
        default="name", alias="sortBy"
    ),
    sort_order: Literal["asc", "desc"] = Query(default="asc", alias="sortOrder"),
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> list[Student]:
    if user.college_id is None:
        raise HTTPException(status_code=403, detail="TPO account has no assigned college")

    students = db.query(Student).filter(Student.college_id == user.college_id)
    if search:
        term = f"%{search.strip()}%"
        search_terms = [
            Student.full_name.ilike(term),
            Student.email.ilike(term),
        ]
        if search.strip().isdecimal():
            search_terms.append(Student.id == int(search.strip()))
        students = students.filter(or_(*search_terms))
    if branch:
        students = students.filter(
            func.lower(Student.department) == branch.strip().lower()
        )
    if graduation_year:
        students = students.filter(
            Student.graduation_year == graduation_year.strip()
        )
    if profile_status:
        students = students.filter(Student.status == profile_status)

    total = students.count()
    sort_columns = {
        "name": Student.full_name,
        "email": Student.email,
        "department": Student.department,
        "graduationYear": Student.graduation_year,
        "status": Student.status,
        "id": Student.id,
    }
    sort_column = sort_columns[sort_by]
    students = students.order_by(
        sort_column.desc() if sort_order == "desc" else sort_column.asc(),
        Student.id.asc(),
    )
    if page is not None or page_size is not None:
        effective_page = page or 1
        effective_page_size = page_size or 50
        response.headers["X-Total-Count"] = str(total)
        response.headers["X-Page"] = str(effective_page)
        response.headers["X-Page-Size"] = str(effective_page_size)
        students = students.offset((effective_page - 1) * effective_page_size).limit(
            effective_page_size
        )
    return students.all()


@router.get("/{student_id:int}", response_model=StudentRead)
def get_student(
    student_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO", "Student")),
) -> Student:
    student = db.query(Student).filter(Student.id == student_id).first()
    if student is None:
        raise HTTPException(status_code=404, detail="Student not found")
    _authorize_student(user, student)
    return student


@router.put("/{student_id:int}", response_model=StudentRead)
def update_student(
    student_id: int,
    student_data: StudentCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> Student:
    student = db.query(Student).filter(Student.id == student_id).first()
    if student is None:
        raise HTTPException(status_code=404, detail="Student not found")
    _authorize_student(user, student)

    old_email = student.email
    for field, value in _student_values(student_data).items():
        setattr(student, field, value)
    student_user = (
        db.query(User)
        .filter(func.lower(User.email) == old_email.lower(), User.role == "Student")
        .first()
    )
    if student_user is not None:
        student_user.email = student.email.lower()
        student_user.full_name = student.full_name
        student_user.phone = student.phone
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409, detail="A student with this email already exists"
        ) from None
    db.refresh(student)
    return student


@router.delete("/{student_id:int}", status_code=status.HTTP_204_NO_CONTENT)
def delete_student(
    student_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> None:
    student = db.query(Student).filter(Student.id == student_id).first()
    if student is None:
        raise HTTPException(status_code=404, detail="Student not found")
    _authorize_student(user, student)
    db.query(User).filter(
        func.lower(User.email) == student.email.lower(), User.role == "Student"
    ).delete(synchronize_session=False)
    db.delete(student)
    db.commit()


@router.get("/{student_id:int}/profile", response_model=StudentProfileRead)
def get_student_profile(
    student_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO", "Student")),
) -> dict[str, object]:
    student = db.query(Student).filter(Student.id == student_id).first()
    if student is None:
        raise HTTPException(status_code=404, detail="Student not found")
    _authorize_student(user, student)
    return _profile_values(student, db)


@router.get("/me/profile", response_model=StudentProfileRead)
def get_my_student_profile(
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Student")),
) -> dict[str, object]:
    student = db.query(Student).filter(func.lower(Student.email) == user.email.lower()).first()
    if student is None:
        raise HTTPException(status_code=404, detail="Student profile not found")
    return _profile_values(student, db)


@router.put("/{student_id:int}/profile", response_model=StudentProfileRead)
def update_student_profile(
    student_id: int,
    profile_data: StudentProfileUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO", "Student")),
) -> dict[str, object]:
    student = db.query(Student).filter(Student.id == student_id).first()
    if student is None:
        raise HTTPException(status_code=404, detail="Student not found")
    _authorize_student(user, student)

    values = profile_data.model_dump()
    for optional_field in ("backlog_count", "experience_years"):
        if optional_field not in profile_data.model_fields_set:
            values.pop(optional_field)
    college_name = values.pop("college", None)
    if values["email"].lower() != student.email.lower():
        raise HTTPException(
            status_code=403,
            detail="Student profile email cannot be changed through this endpoint",
        )
    if user.college_id is not None and student.college_id != user.college_id:
        require_college_access(user, student.college_id)
    if college_name:
        college = db.query(College).filter(College.id == student.college_id).first()
        if college is None or college.college_name.casefold() != college_name.casefold():
            raise HTTPException(
                status_code=403,
                detail="Student college assignment can only be changed by TPO roster management",
            )

    for field, value in values.items():
        setattr(student, field, value)
    linked_student_user = (
        db.query(User)
        .filter(
            func.lower(User.email) == student.email.lower(),
            User.role == "Student",
        )
        .first()
    )
    if linked_student_user is not None:
        linked_student_user.full_name = student.full_name
        linked_student_user.phone = student.phone
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409, detail="A student with this email already exists"
        ) from None
    db.refresh(student)
    return _profile_values(student, db)


@router.put("/me/profile", response_model=StudentProfileRead)
def update_my_student_profile(
    profile_data: StudentProfileUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Student")),
) -> dict[str, object]:
    student = db.query(Student).filter(func.lower(Student.email) == user.email.lower()).first()
    if student is None:
        raise HTTPException(status_code=404, detail="Student profile not found")
    return update_student_profile(student.id, profile_data, db, user)


@router.put("/me/resume")
def upload_my_resume(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Student")),
) -> dict[str, object]:
    student = db.query(Student).filter(func.lower(Student.email) == user.email.lower()).first()
    if student is None:
        raise HTTPException(status_code=404, detail="Student profile not found")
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
    old_key = student.resume_storage_key
    student.resume_storage_key = stored.storage_key
    student.resume_file_name = stored.file_name
    student.resume_content_type = stored.content_type
    student.resume_size_bytes = stored.size_bytes
    try:
        db.commit()
        db.refresh(student)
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


@router.get("/me/resume")
def get_my_resume(
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Student")),
) -> FileResponse:
    student = db.query(Student).filter(func.lower(Student.email) == user.email.lower()).first()
    if student is None or not student.resume_storage_key:
        raise HTTPException(status_code=404, detail="Resume not found")
    try:
        path = private_file_path(student.resume_storage_key)
    except ValueError:
        raise HTTPException(status_code=404, detail="Resume not found") from None
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Resume not found")
    response = FileResponse(
        path,
        media_type=student.resume_content_type or "application/pdf",
        filename=student.resume_file_name or "resume.pdf",
        content_disposition_type="inline",
    )
    response.headers["Cache-Control"] = "private, no-store"
    response.headers["X-Content-Type-Options"] = "nosniff"
    return response


@router.get("/{student_id:int}/resume")
def get_authorized_student_resume(
    student_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO", "Student")),
) -> FileResponse:
    student = db.query(Student).filter(Student.id == student_id).first()
    if student is None:
        raise HTTPException(status_code=404, detail="Student not found")
    _authorize_student(user, student)
    if not student.resume_storage_key:
        raise HTTPException(status_code=404, detail="Resume not found")
    try:
        path = private_file_path(student.resume_storage_key)
    except ValueError:
        raise HTTPException(status_code=404, detail="Resume not found") from None
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Resume not found")
    response = FileResponse(
        path,
        media_type=student.resume_content_type or "application/pdf",
        filename=student.resume_file_name or "resume.pdf",
        content_disposition_type="inline",
    )
    response.headers["Cache-Control"] = "private, no-store"
    response.headers["X-Content-Type-Options"] = "nosniff"
    return response
