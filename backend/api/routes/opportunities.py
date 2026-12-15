from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from backend.api.dependencies import (
    get_db,
    require_college_access,
    require_roles,
)
from backend.api.routes.jobs import (
    _job_response,
    _require_job_management_access,
    _student_can_view_job,
    _student_for_user,
)
from backend.models import (
    Company,
    Job,
    JobApplication,
    JobApplicationStatusHistory,
    Interview,
    SavedOpportunity,
    Student,
    User,
)
from backend.schemas import (
    JobApplicationCreate,
    JobApplicationRead,
    JobApplicationStatusHistoryRead,
    JobApplicationStatusUpdate,
    SavedOpportunityCreate,
    SavedOpportunityRead,
)

router = APIRouter(tags=["opportunities and applications"])


def _application_response(
    application: JobApplication, student: Student, job: Job
) -> JobApplicationRead:
    return JobApplicationRead(
        id=application.id,
        job_id=application.job_id,
        student_id=application.student_id,
        status=application.status,
        cover_letter=application.cover_letter,
        applied_at=application.applied_at,
        updated_at=application.updated_at,
        student_name=student.full_name,
        student_email=student.email,
        department=student.department,
        graduation_year=student.graduation_year,
        job_title=job.title,
        company=job.company,
    )


def _saved_response(
    saved: SavedOpportunity, job: Job
) -> SavedOpportunityRead:
    return SavedOpportunityRead(
        id=saved.id,
        job_id=saved.job_id,
        created_at=saved.created_at,
        job=_job_response(job),
    )


def _application_rows(
    db: Session,
    *,
    student_id: int | None = None,
    job_id: int | None = None,
    college_id: int | None = None,
    search: str | None = None,
    status_filter: str | None = None,
    branch: str | None = None,
    graduation_year: str | None = None,
    page: int | None = None,
    page_size: int | None = None,
    response: Response | None = None,
) -> list[tuple[JobApplication, Student, Job]]:
    query = (
        db.query(JobApplication, Student, Job)
        .join(Student, JobApplication.student_id == Student.id)
        .join(Job, JobApplication.job_id == Job.id)
    )
    if student_id is not None:
        query = query.filter(JobApplication.student_id == student_id)
    if job_id is not None:
        query = query.filter(JobApplication.job_id == job_id)
    if college_id is not None:
        query = query.filter(Student.college_id == college_id)
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            Student.full_name.ilike(term)
            | Student.email.ilike(term)
            | Job.title.ilike(term)
            | Job.company.ilike(term)
        )
    if status_filter:
        query = query.filter(JobApplication.status == status_filter)
    if branch:
        query = query.filter(Student.department.ilike(branch.strip()))
    if graduation_year:
        query = query.filter(Student.graduation_year == graduation_year.strip())

    total = query.count()
    query = query.order_by(JobApplication.applied_at.desc(), JobApplication.id.desc())
    if page is not None or page_size is not None:
        actual_page = page or 1
        actual_page_size = page_size or 50
        if response is not None:
            response.headers["X-Total-Count"] = str(total)
            response.headers["X-Page"] = str(actual_page)
            response.headers["X-Page-Size"] = str(actual_page_size)
        query = query.offset((actual_page - 1) * actual_page_size).limit(
            actual_page_size
        )
    return query.all()


def _can_manage_application(user: User, student: Student, job: Job) -> bool:
    if user.role == "HR":
        company = user.company
        return (
            company is not None
            and job.college_id is None
            and job.company == company.company_name
        )
    return user.role == "TPO" and user.college_id is not None and (
        job.college_id == user.college_id or student.college_id == user.college_id
    )


def _change_application_status(
    *,
    application: JobApplication,
    status_value: str,
    user: User,
    db: Session,
) -> None:
    transitions = {
        "Applied": {"Under Review", "Rejected", "Withdrawn"},
        "Under Review": {"Shortlisted", "Rejected", "Withdrawn"},
        "Shortlisted": {"Interview", "Rejected", "Withdrawn"},
        "Interview": {"Offered", "Rejected", "Withdrawn"},
        "Offered": {"Accepted", "Declined", "Rejected"},
    }
    if (
        status_value != application.status
        and status_value not in transitions.get(application.status, set())
    ):
        raise HTTPException(
            status_code=422,
            detail=f"Application status cannot transition from {application.status} to {status_value}",
        )
    if status_value == application.status:
        return
    previous_status = application.status
    application.status = status_value
    db.add(
        JobApplicationStatusHistory(
            application_id=application.id,
            previous_status=previous_status,
            status=status_value,
            changed_by_user_id=user.id,
        )
    )


@router.post(
    "/api/opportunities/saved",
    response_model=SavedOpportunityRead,
    status_code=status.HTTP_201_CREATED,
    summary="Save an active opportunity",
    responses={
        403: {"description": "Only students may save opportunities."},
        404: {"description": "Opportunity is missing or not available to the student."},
        409: {"description": "The student has already saved this opportunity."},
    },
)
def save_opportunity(
    saved_data: SavedOpportunityCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Student")),
) -> SavedOpportunityRead:
    student = _student_for_user(db, user)
    job = db.query(Job).filter(Job.id == saved_data.job_id).first()
    if job is None or not _student_can_view_job(job, user, student):
        raise HTTPException(status_code=404, detail="Opportunity not found")
    existing = (
        db.query(SavedOpportunity)
        .filter(
            SavedOpportunity.student_id == student.id,
            SavedOpportunity.job_id == job.id,
        )
        .first()
    )
    if existing is not None:
        raise HTTPException(status_code=409, detail="Opportunity is already saved")

    saved = SavedOpportunity(student_id=student.id, job_id=job.id)
    db.add(saved)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Opportunity is already saved") from None
    db.refresh(saved)
    return _saved_response(saved, job)


@router.get(
    "/api/opportunities/saved",
    response_model=list[SavedOpportunityRead],
    summary="List the authenticated student's saved opportunities",
    description="Only currently active opportunities still visible to the student are returned.",
)
def list_saved_opportunities(
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Student")),
) -> list[SavedOpportunityRead]:
    student = _student_for_user(db, user)
    saved_jobs = (
        db.query(SavedOpportunity, Job)
        .join(Job, SavedOpportunity.job_id == Job.id)
        .filter(SavedOpportunity.student_id == student.id)
        .order_by(SavedOpportunity.created_at.desc(), SavedOpportunity.id.desc())
        .all()
    )
    return [
        _saved_response(saved, job)
        for saved, job in saved_jobs
        if _student_can_view_job(job, user, student)
    ]


@router.delete(
    "/api/opportunities/saved/{saved_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove one of the authenticated student's saved opportunities",
    responses={404: {"description": "Saved opportunity does not exist for this student."}},
)
def delete_saved_opportunity(
    saved_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Student")),
) -> None:
    student = _student_for_user(db, user)
    saved = (
        db.query(SavedOpportunity)
        .filter(
            SavedOpportunity.id == saved_id,
            SavedOpportunity.student_id == student.id,
        )
        .first()
    )
    if saved is None:
        raise HTTPException(status_code=404, detail="Saved opportunity not found")
    db.delete(saved)
    db.commit()


@router.post(
    "/api/applications",
    response_model=JobApplicationRead,
    status_code=status.HTTP_201_CREATED,
    summary="Apply to an eligible active job",
    responses={
        403: {"description": "Only students may apply or the student is ineligible."},
        404: {"description": "Job is missing or not visible to the student."},
        409: {"description": "The student has already applied to this job."},
    },
)
def apply_to_job(
    application_data: JobApplicationCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Student")),
) -> JobApplicationRead:
    student = _student_for_user(db, user)
    job = db.query(Job).filter(Job.id == application_data.job_id).first()
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    if not _student_can_view_job(job, user, student):
        raise HTTPException(
            status_code=403,
            detail="This job is unavailable or your recorded profile does not meet its requirements",
        )
    if job.application_url:
        raise HTTPException(
            status_code=409,
            detail="This opportunity uses an external application link",
        )
    existing = (
        db.query(JobApplication)
        .filter(
            JobApplication.student_id == student.id,
            JobApplication.job_id == job.id,
        )
        .first()
    )
    if existing is not None:
        raise HTTPException(status_code=409, detail="An application already exists for this job")

    application = JobApplication(
        student_id=student.id,
        job_id=job.id,
        status="Applied",
        cover_letter=application_data.cover_letter,
    )
    db.add(application)
    try:
        db.flush()
        db.add(
            JobApplicationStatusHistory(
                application_id=application.id,
                previous_status=None,
                status="Applied",
                changed_by_user_id=user.id,
            )
        )
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409, detail="An application already exists for this job"
        ) from None
    db.refresh(application)
    return _application_response(application, student, job)


@router.get(
    "/api/applications/me",
    response_model=list[JobApplicationRead],
    summary="List the authenticated student's applications",
)
def list_my_applications(
    response: Response,
    page: int | None = Query(default=None, ge=1),
    page_size: int | None = Query(default=None, alias="pageSize", ge=1, le=100),
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Student")),
) -> list[JobApplicationRead]:
    student = _student_for_user(db, user)
    rows = _application_rows(
        db,
        student_id=student.id,
        page=page,
        page_size=page_size,
        response=response,
    )
    return [
        _application_response(application, applicant, job)
        for application, applicant, job in rows
    ]


@router.get(
    "/api/applications/{application_id}",
    response_model=JobApplicationRead,
    summary="Retrieve an application visible to the authenticated user",
    responses={404: {"description": "Application does not exist or is not visible."}},
)
def get_application(
    application_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Student", "TPO", "HR")),
) -> JobApplicationRead:
    row = (
        db.query(JobApplication, Student, Job)
        .join(Student, JobApplication.student_id == Student.id)
        .join(Job, JobApplication.job_id == Job.id)
        .filter(JobApplication.id == application_id)
        .first()
    )
    if row is None:
        raise HTTPException(status_code=404, detail="Application not found")
    application, student, job = row
    if user.role == "Student":
        visible = student.email.casefold() == user.email.casefold()
    else:
        visible = _can_manage_application(user, student, job)
    if not visible:
        raise HTTPException(status_code=404, detail="Application not found")
    return _application_response(application, student, job)


@router.get(
    "/api/applications/{application_id}/history",
    response_model=list[JobApplicationStatusHistoryRead],
    summary="Retrieve application status history",
    responses={404: {"description": "Application does not exist or is not visible."}},
)
def get_application_history(
    application_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Student", "TPO", "HR")),
) -> list[JobApplicationStatusHistory]:
    row = (
        db.query(JobApplication, Student, Job)
        .join(Student, JobApplication.student_id == Student.id)
        .join(Job, JobApplication.job_id == Job.id)
        .filter(JobApplication.id == application_id)
        .first()
    )
    if row is None:
        raise HTTPException(status_code=404, detail="Application not found")
    application, student, job = row
    visible = (
        student.email.casefold() == user.email.casefold()
        if user.role == "Student"
        else _can_manage_application(user, student, job)
    )
    if not visible:
        raise HTTPException(status_code=404, detail="Application not found")
    return (
        db.query(JobApplicationStatusHistory)
        .filter(JobApplicationStatusHistory.application_id == application.id)
        .order_by(
            JobApplicationStatusHistory.changed_at,
            JobApplicationStatusHistory.id,
        )
        .all()
    )


@router.post(
    "/api/applications/{application_id}/withdraw",
    response_model=JobApplicationRead,
    summary="Withdraw an application belonging to the authenticated student",
)
def withdraw_application(
    application_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Student")),
) -> JobApplicationRead:
    student = _student_for_user(db, user)
    application = (
        db.query(JobApplication)
        .filter(
            JobApplication.id == application_id,
            JobApplication.student_id == student.id,
        )
        .first()
    )
    if application is None:
        raise HTTPException(status_code=404, detail="Application not found")
    job = db.query(Job).filter(Job.id == application.job_id).first()
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    _change_application_status(
        application=application, status_value="Withdrawn", user=user, db=db
    )
    db.commit()
    db.refresh(application)
    return _application_response(application, student, job)


@router.post(
    "/api/applications/{application_id}/decision",
    response_model=JobApplicationRead,
    summary="Accept or decline an offer belonging to the authenticated student",
)
def respond_to_offer(
    application_id: int,
    decision: JobApplicationStatusUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Student")),
) -> JobApplicationRead:
    if decision.status not in {"Accepted", "Declined"}:
        raise HTTPException(status_code=422, detail="Decision must be Accepted or Declined")
    student = _student_for_user(db, user)
    application = (
        db.query(JobApplication)
        .filter(
            JobApplication.id == application_id,
            JobApplication.student_id == student.id,
        )
        .first()
    )
    if application is None:
        raise HTTPException(status_code=404, detail="Application not found")
    job = db.query(Job).filter(Job.id == application.job_id).first()
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    _change_application_status(
        application=application, status_value=decision.status, user=user, db=db
    )
    db.commit()
    db.refresh(application)
    return _application_response(application, student, job)


@router.get(
    "/api/students/{student_id:int}/applications",
    response_model=list[JobApplicationRead],
    summary="List a TPO's college student's job applications",
    responses={403: {"description": "Student is outside this TPO's college."}},
)
def list_student_applications(
    student_id: int,
    response: Response,
    search: str | None = Query(default=None, min_length=1, max_length=150),
    status_filter: str | None = Query(default=None, alias="status", max_length=30),
    page: int | None = Query(default=None, ge=1),
    page_size: int | None = Query(default=None, alias="pageSize", ge=1, le=100),
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> list[JobApplicationRead]:
    student = db.query(Student).filter(Student.id == student_id).first()
    if student is None:
        raise HTTPException(status_code=404, detail="Student not found")
    require_college_access(user, student.college_id)
    rows = _application_rows(
        db,
        student_id=student.id,
        search=search,
        status_filter=status_filter,
        page=page,
        page_size=page_size,
        response=response,
    )
    return [
        _application_response(application, applicant, job)
        for application, applicant, job in rows
    ]


@router.get(
    "/api/tpo/placements",
    response_model=list[JobApplicationRead],
    summary="List accepted job offers for the authenticated TPO's college",
)
def list_tpo_placements(
    response: Response,
    page: int | None = Query(default=None, ge=1),
    page_size: int | None = Query(default=None, alias="pageSize", ge=1, le=100),
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> list[JobApplicationRead]:
    if user.college_id is None:
        raise HTTPException(status_code=403, detail="TPO account has no assigned college")
    rows = _application_rows(
        db,
        college_id=user.college_id,
        status_filter="Accepted",
        page=page,
        page_size=page_size,
        response=response,
    )
    return [
        _application_response(application, student, job)
        for application, student, job in rows
    ]


@router.get(
    "/api/jobs/{job_id}/applications",
    response_model=list[JobApplicationRead],
    summary="List applicants for a job managed by this TPO or HR account",
    responses={
        403: {"description": "The job is outside the caller's management scope."},
        404: {"description": "Job does not exist."},
    },
)
@router.get(
    "/api/jobs/{job_id}/applicants",
    response_model=list[JobApplicationRead],
    summary="List applicants for a job managed by this TPO or HR account",
    responses={
        403: {"description": "The job is outside the caller's management scope."},
        404: {"description": "Job does not exist."},
    },
)
def list_job_applications(
    job_id: int,
    response: Response,
    search: str | None = Query(default=None, min_length=1, max_length=150),
    status_filter: str | None = Query(default=None, alias="status", max_length=30),
    branch: str | None = Query(default=None, min_length=1, max_length=150),
    graduation_year: str | None = Query(default=None, alias="graduationYear", min_length=1, max_length=20),
    page: int | None = Query(default=None, ge=1),
    page_size: int | None = Query(default=None, alias="pageSize", ge=1, le=100),
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO", "HR")),
) -> list[JobApplicationRead]:
    job = db.query(Job).filter(Job.id == job_id).first()
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    _require_job_management_access(job, user)
    rows = _application_rows(
        db,
        job_id=job.id,
        search=search,
        status_filter=status_filter,
        branch=branch,
        graduation_year=graduation_year,
        page=page,
        page_size=page_size,
        response=response,
    )
    return [
        _application_response(application, student, applied_job)
        for application, student, applied_job in rows
    ]


@router.patch(
    "/api/applications/{application_id}/status",
    response_model=JobApplicationRead,
    summary="Update an application status for a job managed by this account",
    responses={
        403: {"description": "The application is outside the caller's management scope."},
        404: {"description": "Application does not exist."},
        422: {"description": "Invalid application status transition."},
    },
)
def update_application_status(
    application_id: int,
    status_data: JobApplicationStatusUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO", "HR")),
) -> JobApplicationRead:
    application = (
        db.query(JobApplication)
        .filter(JobApplication.id == application_id)
        .first()
    )
    if application is None:
        raise HTTPException(status_code=404, detail="Application not found")
    job = db.query(Job).filter(Job.id == application.job_id).first()
    student = db.query(Student).filter(Student.id == application.student_id).first()
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    if student is None:
        raise HTTPException(status_code=404, detail="Applicant profile not found")
    if not _can_manage_application(user, student, job):
        raise HTTPException(status_code=403, detail="Application is outside your organization scope")
    _change_application_status(
        application=application,
        status_value=status_data.status,
        user=user,
        db=db,
    )
    db.commit()
    db.refresh(application)
    return _application_response(application, student, job)


def _hr_company(user: User, db: Session) -> Company:
    if user.company_id is None:
        raise HTTPException(status_code=404, detail="No company is linked to this HR account")
    company = db.query(Company).filter(Company.id == user.company_id).first()
    if company is None:
        raise HTTPException(status_code=404, detail="Company not found")
    return company


def _hr_application_row(db: Session, application_id: int, company: Company):
    row = (
        db.query(JobApplication, Student, Job)
        .join(Student, JobApplication.student_id == Student.id)
        .join(Job, JobApplication.job_id == Job.id)
        .filter(
            JobApplication.id == application_id,
            Job.company == company.company_name,
            Job.college_id.is_(None),
        )
        .first()
    )
    if row is None:
        raise HTTPException(status_code=404, detail="Application not found")
    return row


def _hr_latest_interview(db: Session, application_id: int) -> Interview | None:
    active_interview = (
        db.query(Interview)
        .filter(
            Interview.application_id == application_id,
            Interview.status.in_(("SCHEDULED", "RESCHEDULED")),
        )
        .order_by(Interview.starts_at.desc(), Interview.id.desc())
        .first()
    )
    if active_interview is not None:
        return active_interview
    return (
        db.query(Interview)
        .filter(Interview.application_id == application_id)
        .order_by(Interview.id.desc())
        .first()
    )


def _hr_application_response(
    application: JobApplication,
    student: Student,
    job: Job,
    interview: Interview | None,
) -> dict[str, object]:
    status_map = {
        "Under Review": "UNDER_REVIEW",
        "Shortlisted": "SHORTLISTED",
        "Interview": "INTERVIEW",
        "Offered": "OFFERED",
        "Accepted": "ACCEPTED",
        "Rejected": "REJECTED",
        "Withdrawn": "WITHDRAWN",
        "Declined": "DECLINED",
        "Applied": "APPLIED",
    }
    college = student.college if hasattr(student, "college") else None
    interview_summary = None
    if interview is not None:
        interview_summary = {
            "id": interview.id,
            "roundName": interview.round_name,
            "startsAt": interview.starts_at,
            "endsAt": interview.ends_at,
            "mode": interview.mode,
            "meetingDetails": interview.meeting_details,
            "interviewer": interview.interviewer,
            "notes": interview.notes,
            "status": interview.status,
        }
    return {
        "id": application.id,
        "name": student.full_name,
        "email": student.email,
        "phone": student.phone,
        "branch": student.department,
        "graduation_year": student.graduation_year,
        "college": college.college_name if college is not None else "Not provided",
        "skills": [skill.strip() for skill in (student.skills or "").split(",") if skill.strip()],
        "job_title": job.title,
        "company": job.company,
        "location": job.location,
        "applied_date": application.applied_at,
        "status": status_map.get(application.status, application.status.upper().replace(" ", "_")),
        "interview": interview_summary,
        "resume_name": student.resume_file_name,
        "resume_available": bool(student.resume_storage_key),
    }


@router.get("/api/hr/applications/")
@router.get("/api/hr/applications")
def list_hr_applications(
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("HR")),
) -> list[dict[str, object]]:
    company = _hr_company(user, db)
    rows = (
        db.query(JobApplication, Student, Job)
        .join(Student, JobApplication.student_id == Student.id)
        .join(Job, JobApplication.job_id == Job.id)
        .filter(
            Job.company == company.company_name,
            Job.college_id.is_(None),
        )
        .order_by(JobApplication.applied_at.desc(), JobApplication.id.desc())
        .limit(limit)
        .all()
    )
    application_ids = [application.id for application, _, _ in rows]
    interviews = (
        db.query(Interview)
        .filter(Interview.application_id.in_(application_ids))
        .order_by(Interview.starts_at.desc(), Interview.id.desc())
        .all()
        if application_ids
        else []
    )
    interviews_by_application: dict[int, Interview] = {}
    for interview in interviews:
        current = interviews_by_application.get(interview.application_id)
        if current is None or (
            current.status not in {"SCHEDULED", "RESCHEDULED"}
            and interview.status in {"SCHEDULED", "RESCHEDULED"}
        ):
            interviews_by_application[interview.application_id] = interview
    return [
        _hr_application_response(
            application,
            student,
            job,
            interviews_by_application.get(application.id),
        )
        for application, student, job in rows
    ]


@router.get("/api/hr/applications/{application_id}")
def get_hr_application(
    application_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("HR")),
) -> dict[str, object]:
    company = _hr_company(user, db)
    application, student, job = _hr_application_row(db, application_id, company)
    return _hr_application_response(
        application,
        student,
        job,
        _hr_latest_interview(db, application.id),
    )


@router.patch("/api/hr/applications/{application_id}/status")
def update_hr_application_status(
    application_id: int,
    body: dict,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("HR")),
) -> dict[str, object]:
    company = _hr_company(user, db)
    application, student, job = _hr_application_row(db, application_id, company)
    status_value = str(body.get("status", "")).strip()
    reverse_map = {
        "APPLIED": "Applied",
        "UNDER_REVIEW": "Under Review",
        "SHORTLISTED": "Shortlisted",
        "INTERVIEW": "Interview",
        "OFFERED": "Offered",
        "ACCEPTED": "Accepted",
        "REJECTED": "Rejected",
        "WITHDRAWN": "Withdrawn",
        "DECLINED": "Declined",
    }
    normalized = reverse_map.get(status_value, status_value)
    try:
        _change_application_status(
            application=application,
            status_value=normalized,
            user=user,
            db=db,
        )
    except HTTPException:
        raise
    db.commit()
    db.refresh(application)
    return _hr_application_response(
        application,
        student,
        job,
        _hr_latest_interview(db, application.id),
    )
