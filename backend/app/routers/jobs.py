
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.jobs import Job, JobStatus
from app.schemas.job import JobCreate, JobUpdate, JobResponse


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
