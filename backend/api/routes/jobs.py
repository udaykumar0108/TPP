"""Job listing, filtering, and CRUD routes for TPO and student screens."""

from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Query as SQLQuery
from sqlalchemy.orm import Session

from backend.api.dependencies import get_db
from backend.models import Job
from backend.schemas import JobCreate, JobRead, JobStatus

router = APIRouter(prefix="/api/jobs", tags=["jobs"])


def _apply_filters(
    jobs: SQLQuery,
    *,
    search: str | None,
    title: str | None,
    company: str | None,
    location: str | None,
    job_type: str | None,
    eligibility: str | None,
) -> SQLQuery:
    if search:
        term = f"%{search.strip()}%"
        jobs = jobs.filter(
            or_(
                Job.title.ilike(term),
                Job.company.ilike(term),
                Job.location.ilike(term),
            )
        )
    if title:
        jobs = jobs.filter(Job.title.ilike(f"%{title.strip()}%"))
    if company:
        jobs = jobs.filter(Job.company.ilike(f"%{company.strip()}%"))
    if location:
        jobs = jobs.filter(Job.location.ilike(f"%{location.strip()}%"))
    if job_type:
        jobs = jobs.filter(Job.job_type == job_type)
    if eligibility:
        jobs = jobs.filter(Job.eligibility.ilike(f"%{eligibility.strip()}%"))
    return jobs


def _effective_status(job: Job) -> str:
    """Derive Expired from deadline without mutating rows during a GET request."""
    stored_status = job.status or "Active"
    if (
        stored_status == "Active"
        and job.deadline is not None
        and job.deadline < date.today()
    ):
        return "Expired"
    return stored_status


def _job_response(job: Job) -> JobRead:
    """Normalize legacy null statuses and expose computed expiration to clients."""
    values = {
        column.name: getattr(job, column.name)
        for column in Job.__table__.columns
    }
    values["status"] = _effective_status(job)
    return JobRead.model_validate(values)


def _apply_status_filter(jobs: SQLQuery, status_filter: JobStatus | None) -> SQLQuery:
    today = date.today()
    if status_filter == "Expired":
        jobs = jobs.filter(
            or_(
                Job.status == "Expired",
                (Job.status == "Active") & (Job.deadline < today),
                Job.status.is_(None) & (Job.deadline < today),
            )
        )
    elif status_filter == "Active":
        jobs = jobs.filter(
            or_(Job.status == "Active", Job.status.is_(None)),
            or_(Job.deadline.is_(None), Job.deadline >= today),
        )
    elif status_filter == "Closed":
        jobs = jobs.filter(Job.status == "Closed")
    return jobs


def _active_job_query(db: Session) -> SQLQuery:
    """Only dated, active, not-yet-expired openings are student opportunities."""
    return db.query(Job).filter(
        Job.status == "Active",
        Job.deadline.is_not(None),
        Job.deadline >= date.today(),
    )


@router.post(
    "",
    response_model=JobRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create a job opening",
    description="Create an opening with a deadline and required eligibility details.",
)
def create_job(job_data: JobCreate, db: Session = Depends(get_db)) -> JobRead:
    job = Job(**job_data.model_dump())
    db.add(job)
    db.commit()
    db.refresh(job)
    return _job_response(job)


@router.get(
    "/active",
    response_model=list[JobRead],
    summary="List active student opportunities",
    description=(
        "Returns active jobs with a deadline today or later. Closed, expired, "
        "and undated jobs are excluded."
    ),
)
def list_active_jobs(
    search: str | None = Query(default=None, min_length=1, max_length=100),
    title: str | None = Query(default=None, min_length=1, max_length=150),
    company: str | None = Query(default=None, min_length=1, max_length=150),
    location: str | None = Query(default=None, min_length=1, max_length=150),
    job_type: str | None = Query(
        default=None, alias="jobType", min_length=1, max_length=50
    ),
    eligibility: str | None = Query(default=None, min_length=1, max_length=200),
    db: Session = Depends(get_db),
) -> list[JobRead]:
    jobs = _apply_filters(
        _active_job_query(db),
        search=search,
        title=title,
        company=company,
        location=location,
        job_type=job_type,
        eligibility=eligibility,
    )
    return [_job_response(job) for job in jobs.order_by(Job.id.desc()).all()]


@router.get(
    "",
    response_model=list[JobRead],
    summary="List and filter job openings",
    description=(
        "Search title/company/location with `search`, or use the individual "
        "filters. Status may be Active, Closed, or Expired."
    ),
)
def list_jobs(
    status_filter: JobStatus | None = Query(default=None, alias="status"),
    search: str | None = Query(default=None, min_length=1, max_length=100),
    title: str | None = Query(default=None, min_length=1, max_length=150),
    company: str | None = Query(default=None, min_length=1, max_length=150),
    location: str | None = Query(default=None, min_length=1, max_length=150),
    job_type: str | None = Query(
        default=None, alias="jobType", min_length=1, max_length=50
    ),
    eligibility: str | None = Query(default=None, min_length=1, max_length=200),
    active_only: bool = Query(
        default=False,
        deprecated=True,
        description="Use GET /api/jobs/active for student opportunities.",
    ),
    db: Session = Depends(get_db),
) -> list[JobRead]:
    jobs = _apply_filters(
        db.query(Job),
        search=search,
        title=title,
        company=company,
        location=location,
        job_type=job_type,
        eligibility=eligibility,
    )
    if active_only:
        jobs = jobs.filter(
            Job.status == "Active",
            Job.deadline.is_not(None),
            Job.deadline >= date.today(),
        )
    else:
        jobs = _apply_status_filter(jobs, status_filter)
    return [_job_response(job) for job in jobs.order_by(Job.id.desc()).all()]


@router.get(
    "/{job_id}",
    response_model=JobRead,
    summary="Get a job opening",
    responses={404: {"description": "Job ID does not exist."}},
)
def get_job(job_id: int, db: Session = Depends(get_db)) -> JobRead:
    job = db.query(Job).filter(Job.id == job_id).first()
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    return _job_response(job)


@router.put(
    "/{job_id}",
    response_model=JobRead,
    summary="Replace a job opening",
    responses={404: {"description": "Job ID does not exist."}},
)
def update_job(
    job_id: int, job_data: JobCreate, db: Session = Depends(get_db)
) -> JobRead:
    job = db.query(Job).filter(Job.id == job_id).first()
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")

    for field, value in job_data.model_dump().items():
        setattr(job, field, value)
    db.commit()
    db.refresh(job)
    return _job_response(job)


@router.delete(
    "/{job_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a job opening",
    responses={404: {"description": "Job ID does not exist."}},
)
def delete_job(job_id: int, db: Session = Depends(get_db)) -> None:
    job = db.query(Job).filter(Job.id == job_id).first()
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    db.delete(job)
    db.commit()
