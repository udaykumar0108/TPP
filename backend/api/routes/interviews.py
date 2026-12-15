from datetime import date, datetime, time, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from backend.api.dependencies import get_db, require_roles
from backend.api.routes.notifications import create_notification
from backend.models import (
    Interview,
    Job,
    JobApplication,
    Student,
    User,
)
from backend.schemas import InterviewCreate, InterviewUpdate


router = APIRouter(tags=["interviews"])


def _application_context(db: Session, application_id: int):
    row = (
        db.query(JobApplication, Student, Job)
        .join(Student, JobApplication.student_id == Student.id)
        .join(Job, JobApplication.job_id == Job.id)
        .filter(JobApplication.id == application_id)
        .first()
    )
    return row


def _require_manager(
    user: User,
    application: JobApplication,
    student: Student,
    job: Job,
) -> None:
    if user.role == "HR":
        company = user.company
        if (
            company is None
            or job.college_id is not None
            or job.company != company.company_name
        ):
            raise HTTPException(status_code=403, detail="Interview access is restricted to your company")
        return
    if user.role == "TPO":
        if user.college_id is None or student.college_id != user.college_id:
            raise HTTPException(status_code=403, detail="Interview access is restricted to your college")
        return
    raise HTTPException(status_code=403, detail="You may not manage interviews")


def _notify_student(db: Session, student: Student, title: str, message: str, interview_id: int) -> None:
    recipient = db.query(User).filter(User.email.ilike(student.email), User.role == "Student").first()
    if recipient is not None:
        create_notification(
            db,
            recipient_user_id=recipient.id,
            title=title,
            message=message,
            notification_type="interview",
            linked_type="interview",
            linked_id=interview_id,
        )


def _response(db: Session, interview: Interview) -> dict[str, object]:
    row = _application_context(db, interview.application_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Interview application not found")
    application, student, job = row
    return {
        "id": interview.id,
        "applicationId": interview.application_id,
        "application_id": interview.application_id,
        "studentId": student.id,
        "student_id": student.id,
        "studentName": student.full_name,
        "student_name": student.full_name,
        "rollNumber": getattr(student, "roll_number", None),
        "roll_number": getattr(student, "roll_number", None),
        "jobTitle": job.title,
        "job_title": job.title,
        "companyName": job.company,
        "company_name": job.company,
        "roundName": interview.round_name,
        "round_name": interview.round_name,
        "startsAt": interview.starts_at,
        "starts_at": interview.starts_at,
        "endsAt": interview.ends_at,
        "ends_at": interview.ends_at,
        "mode": interview.mode,
        "meetingDetails": interview.meeting_details,
        "meeting_details": interview.meeting_details,
        "interviewer": interview.interviewer,
        "notes": interview.notes,
        "status": interview.status,
    }


@router.post("/api/interviews", status_code=201)
def create_interview(
    data: InterviewCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO", "HR")),
) -> dict[str, object]:
    row = _application_context(db, data.application_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Application not found")
    application, student, job = row
    _require_manager(user, application, student, job)
    if application.status not in {"Under Review", "Shortlisted", "Interview"}:
        raise HTTPException(status_code=409, detail="The application must be shortlisted or under review")
    existing = db.query(Interview).filter(
        Interview.application_id == application.id,
        Interview.status.in_(("SCHEDULED", "RESCHEDULED")),
    ).first()
    if existing is not None:
        raise HTTPException(status_code=409, detail="An active interview is already scheduled")
    interview = Interview(
        application_id=application.id,
        round_name=data.round_name,
        starts_at=data.starts_at,
        ends_at=data.ends_at,
        mode=data.mode,
        meeting_details=data.meeting_details,
        interviewer=data.interviewer,
        notes=data.notes,
        status="SCHEDULED",
    )
    application.status = "Interview"
    db.add(interview)
    db.flush()
    _notify_student(
        db,
        student,
        "Interview scheduled",
        f"An interview for {job.title} is scheduled for {data.starts_at.isoformat()}.",
        interview.id,
    )
    db.commit()
    db.refresh(interview)
    return _response(db, interview)


@router.get("/api/interviews")
def list_interviews(
    status_filter: str | None = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO", "HR", "Student")),
) -> list[dict[str, object]]:
    query = (
        db.query(Interview)
        .join(JobApplication, Interview.application_id == JobApplication.id)
        .join(Student, JobApplication.student_id == Student.id)
        .join(Job, JobApplication.job_id == Job.id)
    )
    if status_filter:
        query = query.filter(Interview.status == status_filter.upper())
    if user.role == "Student":
        query = query.filter(Student.email.ilike(user.email))
    elif user.role == "TPO":
        if user.college_id is None:
            return []
        query = query.filter(Student.college_id == user.college_id)
    else:
        if user.company is None:
            raise HTTPException(status_code=404, detail="No company is linked to this HR account")
        query = query.filter(
            Job.college_id.is_(None),
            Job.company == user.company.company_name,
        )
    interviews = query.order_by(Interview.starts_at.asc(), Interview.id.asc()).all()
    return [_response(db, interview) for interview in interviews]


@router.get("/api/interviews/{interview_id}")
def get_interview(
    interview_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO", "HR", "Student")),
) -> dict[str, object]:
    interview = db.query(Interview).filter(Interview.id == interview_id).first()
    if interview is None:
        raise HTTPException(status_code=404, detail="Interview not found")
    row = _application_context(db, interview.application_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Interview application not found")
    application, student, job = row
    if user.role == "Student":
        if student.email.lower() != user.email.lower():
            raise HTTPException(status_code=404, detail="Interview not found")
    else:
        _require_manager(user, application, student, job)
    return _response(db, interview)


@router.patch("/api/interviews/{interview_id}")
def update_interview(
    interview_id: int,
    data: InterviewUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO", "HR")),
) -> dict[str, object]:
    interview = db.query(Interview).filter(Interview.id == interview_id).first()
    if interview is None:
        raise HTTPException(status_code=404, detail="Interview not found")
    row = _application_context(db, interview.application_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Interview application not found")
    application, student, job = row
    _require_manager(user, application, student, job)
    changed = data.model_dump(exclude_unset=True)
    starts_at = changed.get("starts_at", interview.starts_at)
    ends_at = changed.get("ends_at", interview.ends_at)
    if ends_at is not None and ends_at <= starts_at:
        raise HTTPException(status_code=422, detail="Interview end time must be after start time.")
    for field, value in changed.items():
        setattr(interview, field, value)
    interview.status = "RESCHEDULED"
    _notify_student(
        db,
        student,
        "Interview rescheduled",
        f"Your interview for {job.title} has been updated.",
        interview.id,
    )
    db.commit()
    db.refresh(interview)
    return _response(db, interview)


@router.post("/api/interviews/{interview_id}/cancel")
def cancel_interview(
    interview_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO", "HR")),
) -> dict[str, object]:
    interview = db.query(Interview).filter(Interview.id == interview_id).first()
    if interview is None:
        raise HTTPException(status_code=404, detail="Interview not found")
    row = _application_context(db, interview.application_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Interview application not found")
    application, student, job = row
    _require_manager(user, application, student, job)
    if interview.status == "CANCELLED":
        raise HTTPException(status_code=409, detail="Interview is already cancelled")
    interview.status = "CANCELLED"
    _notify_student(db, student, "Interview cancelled", f"Your interview for {job.title} was cancelled.", interview.id)
    db.commit()
    db.refresh(interview)
    return _response(db, interview)


@router.post("/api/interviews/{interview_id}/complete")
def complete_interview(
    interview_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO", "HR")),
) -> dict[str, object]:
    interview = db.query(Interview).filter(Interview.id == interview_id).first()
    if interview is None:
        raise HTTPException(status_code=404, detail="Interview not found")
    row = _application_context(db, interview.application_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Interview application not found")
    application, student, job = row
    _require_manager(user, application, student, job)
    if interview.status == "CANCELLED":
        raise HTTPException(status_code=409, detail="Cancelled interviews cannot be completed")
    interview.status = "COMPLETED"
    _notify_student(db, student, "Interview completed", f"Your interview for {job.title} is complete.", interview.id)
    db.commit()
    db.refresh(interview)
    return _response(db, interview)


@router.get("/api/tpo/interviews/")
def list_tpo_interviews(
    q: str | None = Query(default=None, max_length=150),
    status: str | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> list[dict[str, object]]:
    records = list_interviews(status, db, user)
    filtered = records
    if q:
        term = q.strip().lower()
        filtered = [
            item for item in filtered
            if term in str(item["student_name"]).lower()
            or term in str(item["job_title"]).lower()
            or term in str(item["company_name"]).lower()
        ]
    if date_from:
        start = datetime.combine(date_from, time.min)
        filtered = [item for item in filtered if item["starts_at"] >= start]
    if date_to:
        end = datetime.combine(date_to + timedelta(days=1), time.min)
        filtered = [item for item in filtered if item["starts_at"] < end]
    return [dict(item) for item in filtered]


@router.get("/api/tpo/interviews/{interview_id}")
def get_tpo_interview(
    interview_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> dict[str, object]:
    return get_interview(interview_id, db, user)
