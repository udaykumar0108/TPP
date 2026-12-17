
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.jobs import Job, JobStatus
from app.schemas.job import JobCreate, JobUpdate, JobResponse
from app.schemas.job_compat import JobOpportunityRead


router = APIRouter(
    prefix="/api/jobs",
    tags=["Module 5 - Job Dashboard"],
)


# COMMON HELPER - GET JOB OR RETURN 404
def get_job_or_404(db: Session, job_id: int) -> Job:
    job = db.get(Job, job_id)

    if job is None:
        raise HTTPException(
            status_code=404,
            detail="Job not found",
        )

    return job


# COMMON HELPER - SAVE JOB
def save_job(db: Session, job: Job, error_message: str) -> Job:
    try:
        db.commit()
        db.refresh(job)
        return job

    except SQLAlchemyError as exc:
        db.rollback()

        print(f"\nDATABASE ERROR - {error_message}:")
        print(repr(exc))

        raise HTTPException(
            status_code=500,
            detail=error_message,
        ) from exc


def _normalized_work_mode(value: str | None) -> str | None:
    if not value:
        return None
    normalized = value.strip().casefold().replace("_", "-")
    if normalized in {"onsite", "on-site", "office", "in-person"}:
        return "On-site"
    if normalized == "hybrid":
        return "Hybrid"
    if normalized == "remote":
        return "Remote"
    return None


def _experience_level(value: str | None) -> str:
    normalized = (value or "").casefold()
    if "fresher" in normalized or "entry" in normalized:
        return "Fresher"
    if "experience" in normalized or "experienced" in normalized:
        return "Experienced"
    return "Any"


def _job_opportunity_read(job: Job) -> JobOpportunityRead:
    status_label = {
        JobStatus.DRAFT: "Draft",
        JobStatus.OPEN: "Active",
        JobStatus.CLOSED: "Closed",
        JobStatus.EXPIRED: "Expired",
        JobStatus.ARCHIVED: "Closed",
    }.get(job.status, "Closed")
    eligibility = []
    if job.degree:
        eligibility.append(job.degree)
    if job.branches:
        eligibility.append("Branches: " + ", ".join(job.branches))
    if job.graduation_years:
        eligibility.append("Graduation years: " + ", ".join(job.graduation_years))
    if job.cgpa is not None:
        eligibility.append(f"Minimum CGPA: {job.cgpa}")
    if job.backlogs:
        eligibility.append(f"Backlogs: {job.backlogs}")
    salary = None
    if job.salary_min is not None or job.salary_max is not None:
        low = str(job.salary_min) if job.salary_min is not None else None
        high = str(job.salary_max) if job.salary_max is not None else None
        salary = f"{low} - {high}" if low and high and low != high else low or high
    return JobOpportunityRead(
        id=job.id,
        college_id=None,
        recruiter_id=job.recruiter_id,
        title=job.title,
        company=job.company_name or "Company",
        location=job.location,
        job_type=job.employment_type,
        salary=salary,
        salary_currency=job.currency,
        eligibility="; ".join(eligibility) or None,
        description=job.description,
        deadline=job.application_deadline.date().isoformat(),
        status=status_label,
        category=job.category,
        work_mode=_normalized_work_mode(job.work_mode),
        required_skills=job.required_skills or [],
        degree=job.degree,
        required_branches=job.branches or [],
        graduation_years=job.graduation_years or [],
        min_cgpa=float(job.cgpa) if job.cgpa is not None else None,
        max_backlogs=int(job.backlogs) if job.backlogs and job.backlogs.isdecimal() else None,
        min_experience_years=None,
        max_experience_years=None,
        experience_level=_experience_level(job.experience),
        recruitment_type="Both",
        is_walk_in=False,
        application_url=None,
        recruitment_stages=[],
        contact_information=None,
        target_college_ids=[],
        created_at=job.created_at,
    )


@router.get("/active", response_model=list[JobOpportunityRead])
def get_active_job_opportunities(
    search: str | None = Query(default=None, max_length=200),
    location: str | None = Query(default=None, max_length=200),
    job_type: str | None = Query(default=None, alias="jobType", max_length=50),
    category: str | None = Query(default=None, max_length=100),
    work_mode: str | None = Query(default=None, alias="workMode", max_length=50),
    experience_level: str | None = Query(default=None, alias="experienceLevel", max_length=30),
    recruitment_type: str | None = Query(default=None, alias="recruitmentType", max_length=30),
    walk_in: bool | None = Query(default=None, alias="walkIn"),
    skill: str | None = Query(default=None, max_length=100),
    eligibility: str | None = Query(default=None, max_length=200),
    branch: str | None = Query(default=None, max_length=150),
    graduation_year: str | None = Query(default=None, alias="graduationYear", max_length=10),
    page_size: int = Query(default=100, alias="pageSize", ge=1, le=100),
    db: Session = Depends(get_db),
):
    query = select(Job).where(
        Job.status == JobStatus.OPEN,
        Job.application_deadline > datetime.now(timezone.utc),
    ).order_by(Job.created_at.desc())
    records = db.scalars(query).all()

    def contains(value: str | None, needle: str | None) -> bool:
        return not needle or (value or "").casefold().find(needle.strip().casefold()) >= 0

    filtered = []
    for job in records:
        item = _job_opportunity_read(job)
        if search and not any(
            contains(value, search)
            for value in (job.title, job.company_name, job.location, job.category)
        ):
            continue
        if not contains(job.location, location):
            continue
        if job_type and (job.employment_type or "").casefold() != job_type.casefold():
            continue
        if not contains(job.category, category):
            continue
        if work_mode and item.work_mode != _normalized_work_mode(work_mode):
            continue
        if experience_level and item.experience_level.casefold() != experience_level.casefold():
            continue
        if recruitment_type and item.recruitment_type not in {"Both", recruitment_type}:
            continue
        if walk_in is True:
            continue
        if skill and not any(skill.casefold() in entry.casefold() for entry in item.required_skills):
            continue
        if not contains(item.eligibility, eligibility):
            continue
        if branch and item.required_branches and not any(
            branch.casefold() == entry.casefold() for entry in item.required_branches
        ):
            continue
        if graduation_year and item.graduation_years and graduation_year not in item.graduation_years:
            continue
        filtered.append(item)
    return filtered[:page_size]


# 1. CREATE JOB
@router.post(
    "",
    response_model=JobResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_job(
    job_data: JobCreate,
    db: Session = Depends(get_db),
):
    job = Job(
        **job_data.model_dump(),
        status=JobStatus.DRAFT,
    )

    db.add(job)

    return save_job(db, job, "Unable to create job")


# 2. SEARCH AND FILTER PUBLISHED JOBS
@router.get("", response_model=list[JobResponse])
def get_jobs(
    search: str | None = Query(default=None),
    location: str | None = Query(default=None),
    category: str | None = Query(default=None),
    employment_type: str | None = Query(default=None),
    work_mode: str | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=10, ge=1, le=100),
    db: Session = Depends(get_db),
):
    query = select(Job).where(
        Job.status == JobStatus.OPEN,
        Job.application_deadline > datetime.now(timezone.utc),
    )

    if search:
        query = query.where(Job.title.ilike(f"%{search}%"))

    if location:
        query = query.where(Job.location.ilike(f"%{location}%"))

    if category:
        query = query.where(Job.category.ilike(f"%{category}%"))

    if employment_type:
        query = query.where(Job.employment_type == employment_type)

    if work_mode:
        query = query.where(Job.work_mode == work_mode)

    query = query.order_by(Job.created_at.desc())
    query = query.offset((page - 1) * limit).limit(limit)

    try:
        return db.scalars(query).all()

    except SQLAlchemyError as exc:
        print(f"DATABASE ERROR - Fetch jobs: {exc!r}")

        raise HTTPException(
            status_code=500,
            detail="Unable to fetch jobs",
        ) from exc


# 3. HR DASHBOARD - FETCH ALL JOBS
@router.get("/dashboard", response_model=list[JobResponse])
def get_dashboard_jobs(
    db: Session = Depends(get_db),
):
    query = select(Job).order_by(Job.created_at.desc())

    try:
        return db.scalars(query).all()

    except SQLAlchemyError as exc:
        print(f"DATABASE ERROR - Fetch dashboard jobs: {exc!r}")

        raise HTTPException(
            status_code=500,
            detail="Unable to fetch dashboard jobs",
        ) from exc


# 4. HR DASHBOARD - GET JOB DETAILS BY ID
@router.get("/dashboard/{job_id}", response_model=JobResponse)
def get_dashboard_job(
    job_id: int,
    db: Session = Depends(get_db),
):
    return get_job_or_404(db, job_id)


# 5. GET JOB DETAILS - STUDENT
@router.get("/{job_id}", response_model=JobResponse)
def get_job(
    job_id: int,
    db: Session = Depends(get_db),
):
    job = get_job_or_404(db, job_id)

    if job.status != JobStatus.OPEN:
        raise HTTPException(
            status_code=404,
            detail="Job is not available",
        )

    if job.application_deadline <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=404,
            detail="Job application deadline has expired",
        )

    return job


# 6. UPDATE DRAFT JOB
@router.patch("/{job_id}", response_model=JobResponse)
def update_job(
    job_id: int,
    job_data: JobUpdate,
    db: Session = Depends(get_db),
):
    job = get_job_or_404(db, job_id)

    if job.status != JobStatus.DRAFT:
        raise HTTPException(
            status_code=400,
            detail="Only draft jobs can be updated",
        )

    changes = job_data.model_dump(exclude_unset=True)

    required_fields = {
        "title",
        "description",
        "employment_type",
        "work_mode",
        "location",
        "application_deadline",
    }

    for field, value in changes.items():
        if field in required_fields and value is None:
            raise HTTPException(
                status_code=422,
                detail=f"{field} cannot be null",
            )

    new_min = changes.get("salary_min", job.salary_min)
    new_max = changes.get("salary_max", job.salary_max)

    if (
        new_min is not None
        and new_max is not None
        and new_max < new_min
    ):
        raise HTTPException(
            status_code=422,
            detail="Maximum salary cannot be less than minimum salary",
        )

    for field, value in changes.items():
        setattr(job, field, value)

    return save_job(db, job, "Unable to update job")


# 7. PUBLISH JOB
@router.post("/{job_id}/publish", response_model=JobResponse)
def publish_job(
    job_id: int,
    db: Session = Depends(get_db),
):
    job = get_job_or_404(db, job_id)

    if job.status != JobStatus.DRAFT:
        raise HTTPException(
            status_code=400,
            detail="Only draft jobs can be published",
        )

    if job.application_deadline <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=400,
            detail="Application deadline has expired",
        )

    job.status = JobStatus.OPEN

    return save_job(db, job, "Unable to publish job")


# 8. CLOSE JOB
@router.post("/{job_id}/close", response_model=JobResponse)
def close_job(
    job_id: int,
    db: Session = Depends(get_db),
):
    job = get_job_or_404(db, job_id)

    if job.status != JobStatus.OPEN:
        raise HTTPException(
            status_code=400,
            detail="Only open jobs can be closed",
        )

    job.status = JobStatus.CLOSED

    return save_job(db, job, "Unable to close job")


# 9. REOPEN JOB
@router.post("/{job_id}/reopen", response_model=JobResponse)
def reopen_job(
    job_id: int,
    db: Session = Depends(get_db),
):
    job = get_job_or_404(db, job_id)

    if job.status != JobStatus.CLOSED:
        raise HTTPException(
            status_code=400,
            detail="Only closed jobs can be reopened",
        )

    if job.application_deadline <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=400,
            detail="Expired jobs cannot be reopened",
        )

    job.status = JobStatus.OPEN

    return save_job(db, job, "Unable to reopen job")
