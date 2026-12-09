"""Student roster and profile routes used by TPO and student screens."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from backend.api.dependencies import get_db
from backend.models import College, Student
from backend.schemas import (
    StudentCreate,
    StudentProfileRead,
    StudentProfileUpdate,
    StudentRead,
)

router = APIRouter(prefix="/api/students", tags=["students"])


def _student_values(student_data: StudentCreate) -> dict[str, object]:
    """Translate roster API names to the student table's column names."""
    values = student_data.model_dump()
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
    }


@router.post("", response_model=StudentRead, status_code=status.HTTP_201_CREATED)
def create_student(
    student_data: StudentCreate, db: Session = Depends(get_db)
) -> Student:
    student = Student(**_student_values(student_data))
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


@router.get("", response_model=list[StudentRead])
def list_students(db: Session = Depends(get_db)) -> list[Student]:
    return db.query(Student).order_by(Student.full_name).all()


@router.get("/{student_id}", response_model=StudentRead)
def get_student(student_id: int, db: Session = Depends(get_db)) -> Student:
    student = db.query(Student).filter(Student.id == student_id).first()
    if student is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.put("/{student_id}", response_model=StudentRead)
def update_student(
    student_id: int,
    student_data: StudentCreate,
    db: Session = Depends(get_db),
) -> Student:
    student = db.query(Student).filter(Student.id == student_id).first()
    if student is None:
        raise HTTPException(status_code=404, detail="Student not found")

    for field, value in _student_values(student_data).items():
        setattr(student, field, value)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409, detail="A student with this email already exists"
        ) from None
    db.refresh(student)
    return student


@router.delete("/{student_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_student(student_id: int, db: Session = Depends(get_db)) -> None:
    student = db.query(Student).filter(Student.id == student_id).first()
    if student is None:
        raise HTTPException(status_code=404, detail="Student not found")
    db.delete(student)
    db.commit()


@router.get("/{student_id}/profile", response_model=StudentProfileRead)
def get_student_profile(
    student_id: int, db: Session = Depends(get_db)
) -> dict[str, object]:
    student = db.query(Student).filter(Student.id == student_id).first()
    if student is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return _profile_values(student, db)


@router.put("/{student_id}/profile", response_model=StudentProfileRead)
def update_student_profile(
    student_id: int,
    profile_data: StudentProfileUpdate,
    db: Session = Depends(get_db),
) -> dict[str, object]:
    student = db.query(Student).filter(Student.id == student_id).first()
    if student is None:
        raise HTTPException(status_code=404, detail="Student not found")

    values = profile_data.model_dump()
    college_name = values.pop("college", None)
    if college_name:
        # The form sends a college name; persist the normalized foreign-key link.
        college = (
            db.query(College)
            .filter(College.college_name == college_name)
            .first()
        )
        if college is None:
            college = College(college_name=college_name)
            db.add(college)
            db.flush()
        student.college_id = college.id
    else:
        student.college_id = None

    for field, value in values.items():
        setattr(student, field, value)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409, detail="A student with this email already exists"
        ) from None
    db.refresh(student)
    return _profile_values(student, db)
