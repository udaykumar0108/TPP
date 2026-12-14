from datetime import date
from decimal import Decimal, InvalidOperation
import re
from typing import Literal

from fastapi import APIRouter, Body, Depends, HTTPException, Query, Response, status
from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Query as SQLQuery
from sqlalchemy.orm import Session

from backend.api.dependencies import (
    get_db,
    require_college_access,
    require_roles,
)
from backend.api.routes.notifications import create_notification
from backend.models import College, Job, Notification, Student, User
from backend.schemas import JobCreate, JobPatch, JobRead, JobStatus

router = APIRouter(prefix="/api/jobs", tags=["jobs"])

JobSort = Literal["createdAt", "title", "company", "deadline", "status"]


def _apply_filters(
    jobs: SQLQuery,
    *,
    search: str | None,
    title: str | None,
    company: str | None,
    location: str | None,
    job_type: str | None,
    eligibility: str | None,
    skill: str | None,
    category: str | None,
    work_mode: str | None,
    branch: str | None,
    graduation_year: str | None,
    experience_level: str | None,
    recruitment_type: str | None,
    walk_in: bool | None,
) -> SQLQuery:
    if search:
        term = f"%{search.strip()}%"
        jobs = jobs.filter(
            or_(
                Job.title.ilike(term),
                Job.company.ilike(term),
                Job.location.ilike(term),
                Job.category.ilike(term),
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
    if skill:
        jobs = jobs.filter(Job.required_skills.contains([skill.strip()]))
    if category:
        jobs = jobs.filter(Job.category.ilike(f"%{category.strip()}%"))
    if work_mode:
        jobs = jobs.filter(Job.work_mode == work_mode)
    if branch:
        jobs = jobs.filter(
            or_(
                Job.required_branches == [],
                Job.required_branches.contains([branch.strip()]),
            )
        )
    if graduation_year:
        jobs = jobs.filter(
            or_(
                Job.graduation_years == [],
                Job.graduation_years.contains([graduation_year.strip()]),
            )
        )
    if experience_level:
        jobs = jobs.filter(Job.experience_level == experience_level)
    if recruitment_type:
        jobs = jobs.filter(
            or_(
                Job.recruitment_type == recruitment_type,
                Job.recruitment_type == "Both",
            )
        )
    if walk_in is not None:
        jobs = jobs.filter(Job.is_walk_in == walk_in)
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
    """Normalize legacy rows and serialize target colleges for API clients."""
    values = {column.name: getattr(job, column.name) for column in Job.__table__.columns}
    values["status"] = _effective_status(job)
    values["target_college_ids"] = sorted(college.id for college in job.target_colleges)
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
    elif status_filter in {"Draft", "Closed"}:
        jobs = jobs.filter(Job.status == status_filter)
    return jobs


def _visible_job_query(db: Session, user: User) -> SQLQuery:
    jobs = db.query(Job)
    if user.role in {"TPO", "Student"}:
        jobs = jobs.filter(
            or_(Job.college_id.is_(None), Job.college_id == user.college_id)
        )
    elif user.role == "HR":
        jobs = jobs.filter(Job.college_id.is_(None))
    if user.role in {"TPO", "Student"}:
        jobs = jobs.filter(
            or_(
                ~Job.target_colleges.any(),
                Job.target_colleges.any(College.id == user.college_id),
            )
        )
    return jobs


def _require_job_management_access(job: Job, user: User) -> None:
    if user.role == "TPO":
        require_college_access(user, job.college_id)
    elif user.role == "HR" and job.college_id is not None:
        raise HTTPException(
            status_code=403,
            detail="HR users may only manage global jobs",
        )


def _active_job_query(db: Session, user: User) -> SQLQuery:
    """Only dated, published, not-yet-expired openings are student opportunities."""
    return _visible_job_query(db, user).filter(
        Job.status == "Active",
        Job.deadline.is_not(None),
        Job.deadline >= date.today(),
    )


def _student_for_user(db: Session, user: User) -> Student:
    student = (
        db.query(Student)
        .filter(Student.email.ilike(user.email))
        .first()
    )
    if student is None or student.status != "Active":
        raise HTTPException(status_code=403, detail="Active student profile not found")
    return student


def _decimal_or_none(value: str | Decimal | None) -> Decimal | None:
    if value is None or value == "":
        return None
    try:
        return Decimal(str(value))
    except InvalidOperation:
        return None


def _is_student_eligible(job: Job, student: Student) -> bool:
    if job.required_branches and student.department.strip().casefold() not in {
        branch.strip().casefold() for branch in job.required_branches
    }:
        return False
    if job.graduation_years and student.graduation_year not in job.graduation_years:
        return False
    if job.required_skills:
        student_skills = (student.skills or "").casefold()
        if any(skill.casefold() not in student_skills for skill in job.required_skills):
            return False
    if job.min_cgpa is not None:
        student_cgpa = _decimal_or_none(student.cgpa)
        if student_cgpa is None or student_cgpa < job.min_cgpa:
            return False
    if job.max_backlogs is not None:
        if student.backlog_count is None or student.backlog_count > job.max_backlogs:
            return False
    experience = student.experience_years
    if job.experience_level == "Fresher" and experience is not None and experience > 0:
        return False
    if job.experience_level == "Experienced" and (experience is None or experience <= 0):
        return False
    if job.min_experience_years is not None and (
        experience is None or experience < job.min_experience_years
    ):
        return False
    if job.max_experience_years is not None and (
        experience is None or experience > job.max_experience_years
    ):
        return False
    return True


def _student_can_view_job(job: Job, user: User, student: Student) -> bool:
    if job.college_id not in {None, user.college_id}:
        return False
    if job.target_colleges and user.college_id not in {
        college.id for college in job.target_colleges
    }:
        return False
    if (
        job.status != "Active"
        or job.deadline is None
        or job.deadline < date.today()
    ):
        return False
    return _is_student_eligible(job, student)


def _target_colleges(
    db: Session, job_data: JobCreate, user: User
) -> list[College]:
    target_ids = sorted(set(job_data.target_college_ids))
    if not target_ids:
        return []
    colleges = db.query(College).filter(College.id.in_(target_ids)).all()
    if {college.id for college in colleges} != set(target_ids):
        raise HTTPException(status_code=422, detail="One or more target colleges do not exist")
    if user.role == "TPO" and (
        user.college_id is None or set(target_ids) != {user.college_id}
    ):
        raise HTTPException(
            status_code=403,
            detail="TPO users may target only their own college",
        )
    return colleges


def _validate_status_transition(job: Job, target_status: str) -> None:
    current_status = _effective_status(job)
    transitions = {
        "Draft": {"Draft", "Active", "Closed"},
        "Active": {"Active", "Closed"},
        "Closed": {"Closed", "Active"},
        "Expired": {"Active", "Closed"},
    }
    if target_status not in transitions.get(current_status, set()):
        raise HTTPException(
            status_code=422,
            detail=f"Job status cannot transition from {current_status} to {target_status}",
        )


def _validate_publishable_values(values: dict[str, object]) -> None:
    missing = [
        field
        for field in ("location", "job_type", "work_mode", "deadline")
        if not values.get(field)
    ]
    deadline = values.get("deadline")
    if missing:
        raise HTTPException(
            status_code=422,
            detail="Publishing requires " + ", ".join(missing) + ".",
        )
    if isinstance(deadline, date) and deadline < date.today():
        raise HTTPException(
            status_code=422,
            detail="The application deadline must be today or later.",
        )


def _save_job_update(
    *,
    job: Job,
    job_data: JobCreate,
    supplied_fields: set[str],
    user: User,
    db: Session,
) -> JobRead:
    _require_job_management_access(job, user)
    target_status = (
        job_data.status if "status" in supplied_fields else (job.status or "Active")
    )
    if "status" in supplied_fields:
        _validate_status_transition(job, target_status)

    values = job_data.model_dump(exclude={"target_college_ids"})
    candidate = {
        column.name: getattr(job, column.name)
        for column in Job.__table__.columns
    }
    candidate.update(
        {
            field: value
            for field, value in values.items()
            if field in supplied_fields
        }
    )
    candidate["status"] = target_status
    if target_status == "Active":
        _validate_publishable_values(candidate)

    if "target_college_ids" in supplied_fields:
        targets = _target_colleges(db, job_data, user)
        job.target_colleges = targets

    for field, value in values.items():
        if field in supplied_fields:
            setattr(job, field, value)
    if "status" not in supplied_fields:
        job.status = candidate["status"]

    db.commit()
    db.refresh(job)
    return _job_response(job)


def _transition_job(
    *,
    job: Job,
    status_value: str,
    user: User,
    db: Session,
) -> JobRead:
    _require_job_management_access(job, user)
    _validate_status_transition(job, status_value)
    if status_value == "Active":
        values = {
            column.name: getattr(job, column.name)
            for column in Job.__table__.columns
        }
        _validate_publishable_values(values)
    job.status = status_value
    db.commit()
    db.refresh(job)
    return _job_response(job)


def _sort_job_query(jobs: SQLQuery, sort_by: JobSort, sort_order: str) -> SQLQuery:
    sort_columns = {
        "createdAt": Job.created_at,
        "title": Job.title,
        "company": Job.company,
        "deadline": Job.deadline,
        "status": Job.status,
    }
    column = sort_columns[sort_by]
    return jobs.order_by(
        column.desc() if sort_order == "desc" else column.asc(),
        Job.id.desc(),
    )


def _set_pagination_headers(
    response: Response, *, total: int, page: int, page_size: int
) -> None:
    response.headers["X-Total-Count"] = str(total)
    response.headers["X-Page"] = str(page)
    response.headers["X-Page-Size"] = str(page_size)


@router.post(
    "",
    response_model=JobRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create a job opening",
    description=(
        "TPOs create college-owned jobs; HR creates global jobs. Drafts may be "
        "incomplete, while published jobs require core details and a deadline."
    ),
)
def create_job(
    job_data: JobCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO", "HR")),
) -> JobRead:
    if user.role == "TPO" and user.college_id is None:
        raise HTTPException(status_code=403, detail="TPO account has no assigned college")
    targets = _target_colleges(db, job_data, user)
    values = job_data.model_dump(exclude={"target_college_ids"})
    job = Job(
        **values,
        college_id=user.college_id if user.role == "TPO" else None,
        recruiter_id=user.id,
        target_colleges=targets,
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    return _job_response(job)


def _disclosed_salary_matches(salary_text: str | None, min_salary: float | None) -> bool:
    if min_salary is None:
        return True
    if not salary_text:
        return False
    match = re.search(r"\d+(?:,\d+)*(?:\.\d+)?", salary_text)
    if not match:
        return False
    try:
        numeric = float(match.group(0).replace(",", ""))
    except ValueError:
        return False
    return numeric >= min_salary


@router.get(
    "/active",
    response_model=list[JobRead],
    summary="List active student opportunities",
    description=(
        "Returns active, dated jobs visible to the authenticated user. Students "
        "additionally receive only jobs matching target colleges and recorded "
        "branch, year, CGPA, backlog, skills, and experience requirements."
    ),
)
def list_active_jobs(
    response: Response,
    search: str | None = Query(default=None, min_length=1, max_length=100),
    title: str | None = Query(default=None, min_length=1, max_length=150),
    company: str | None = Query(default=None, min_length=1, max_length=150),
    location: str | None = Query(default=None, min_length=1, max_length=150),
    job_type: str | None = Query(default=None, alias="jobType", min_length=1, max_length=50),
    eligibility: str | None = Query(default=None, min_length=1, max_length=200),
    skill: str | None = Query(default=None, min_length=1, max_length=100),
    category: str | None = Query(default=None, min_length=1, max_length=100),
    work_mode: Literal["On-site", "Hybrid", "Remote"] | None = Query(default=None, alias="workMode"),
    branch: str | None = Query(default=None, min_length=1, max_length=150),
    graduation_year: str | None = Query(default=None, alias="graduationYear", min_length=1, max_length=20),
    experience_level: Literal["Any", "Fresher", "Experienced"] | None = Query(default=None, alias="experienceLevel"),
    recruitment_type: Literal["Campus", "Off-campus", "Both"] | None = Query(default=None, alias="recruitmentType"),
    walk_in: bool | None = Query(default=None, alias="walkIn"),
    min_salary: float | None = Query(default=None, alias="minSalary", ge=0),
    page: int | None = Query(default=None, ge=1),
    page_size: int | None = Query(default=None, alias="pageSize", ge=1, le=100),
    sort_by: JobSort = Query(default="createdAt", alias="sortBy"),
    sort_order: Literal["asc", "desc"] = Query(default="desc", alias="sortOrder"),
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO", "HR", "Student")),
) -> list[JobRead]:
    jobs = _apply_filters(
        _active_job_query(db, user),
        search=search,
        title=title,
        company=company,
        location=location,
        job_type=job_type,
        eligibility=eligibility,
        skill=skill,
        category=category,
        work_mode=work_mode,
        branch=branch,
        graduation_year=graduation_year,
        experience_level=experience_level,
        recruitment_type=recruitment_type,
        walk_in=walk_in,
    )

    paginated = page is not None or page_size is not None
    effective_page = page or 1
    effective_page_size = page_size or 50
    if user.role == "Student":
        student = _student_for_user(db, user)
        records = [
            job
            for job in _sort_job_query(jobs, sort_by, sort_order).all()
            if _student_can_view_job(job, user, student)
            and _disclosed_salary_matches(job.salary, min_salary)
        ]
        total = len(records)
        if paginated:
            start = (effective_page - 1) * effective_page_size
            records = records[start : start + effective_page_size]
    elif min_salary is not None:
        records = [
            job
            for job in _sort_job_query(jobs, sort_by, sort_order).all()
            if _disclosed_salary_matches(job.salary, min_salary)
        ]
        total = len(records)
        if paginated:
            start = (effective_page - 1) * effective_page_size
            records = records[start : start + effective_page_size]
    else:
        total = jobs.count()
        ordered_jobs = _sort_job_query(jobs, sort_by, sort_order)
        if paginated:
            start = (effective_page - 1) * effective_page_size
            ordered_jobs = ordered_jobs.offset(start).limit(effective_page_size)
        records = ordered_jobs.all()

    if paginated:
        _set_pagination_headers(
            response,
            total=total,
            page=effective_page,
            page_size=effective_page_size,
        )
    return [_job_response(job) for job in records]


@router.get(
    "",
    response_model=list[JobRead],
    summary="List and filter authorized job openings",
    description=(
        "TPOs see global and own-college jobs; HR sees global jobs only. "
        "Optional page/pageSize keep the array response and add pagination headers."
    ),
)
def list_jobs(
    response: Response,
    status_filter: JobStatus | None = Query(default=None, alias="status"),
    search: str | None = Query(default=None, min_length=1, max_length=100),
    title: str | None = Query(default=None, min_length=1, max_length=150),
    company: str | None = Query(default=None, min_length=1, max_length=150),
    location: str | None = Query(default=None, min_length=1, max_length=150),
    job_type: str | None = Query(default=None, alias="jobType", min_length=1, max_length=50),
    eligibility: str | None = Query(default=None, min_length=1, max_length=200),
    skill: str | None = Query(default=None, min_length=1, max_length=100),
    category: str | None = Query(default=None, min_length=1, max_length=100),
    work_mode: Literal["On-site", "Hybrid", "Remote"] | None = Query(default=None, alias="workMode"),
    branch: str | None = Query(default=None, min_length=1, max_length=150),
    graduation_year: str | None = Query(default=None, alias="graduationYear", min_length=1, max_length=20),
    experience_level: Literal["Any", "Fresher", "Experienced"] | None = Query(default=None, alias="experienceLevel"),
    recruitment_type: Literal["Campus", "Off-campus", "Both"] | None = Query(default=None, alias="recruitmentType"),
    walk_in: bool | None = Query(default=None, alias="walkIn"),
    active_only: bool = Query(default=False, deprecated=True),
    page: int | None = Query(default=None, ge=1),
    page_size: int | None = Query(default=None, alias="pageSize", ge=1, le=100),
    sort_by: JobSort = Query(default="createdAt", alias="sortBy"),
    sort_order: Literal["asc", "desc"] = Query(default="desc", alias="sortOrder"),
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO", "HR")),
) -> list[JobRead]:
    jobs = _apply_filters(
        _visible_job_query(db, user),
        search=search,
        title=title,
        company=company,
        location=location,
        job_type=job_type,
        eligibility=eligibility,
        skill=skill,
        category=category,
        work_mode=work_mode,
        branch=branch,
        graduation_year=graduation_year,
        experience_level=experience_level,
        recruitment_type=recruitment_type,
        walk_in=walk_in,
    )
    if active_only:
        jobs = jobs.filter(
            Job.status == "Active",
            Job.deadline.is_not(None),
            Job.deadline >= date.today(),
        )
    else:
        jobs = _apply_status_filter(jobs, status_filter)

    paginated = page is not None or page_size is not None
    effective_page = page or 1
    effective_page_size = page_size or 50
    total = jobs.count()
    ordered_jobs = _sort_job_query(jobs, sort_by, sort_order)
    if paginated:
        ordered_jobs = ordered_jobs.offset(
            (effective_page - 1) * effective_page_size
        ).limit(effective_page_size)
        _set_pagination_headers(
            response,
            total=total,
            page=effective_page,
            page_size=effective_page_size,
        )
    return [_job_response(job) for job in ordered_jobs.all()]


@router.get(
    "/{job_id}",
    response_model=JobRead,
    summary="Get an authorized job opening",
    responses={404: {"description": "Job does not exist or is not visible to this user."}},
)
def get_job(
    job_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO", "HR", "Student")),
) -> JobRead:
    job = db.query(Job).filter(Job.id == job_id).first()
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    if user.role == "HR" and job.college_id is not None:
        raise HTTPException(status_code=404, detail="Job not found")
    if user.role == "Student":
        student = _student_for_user(db, user)
        if not _student_can_view_job(job, user, student):
            raise HTTPException(status_code=404, detail="Job not found")
    elif user.role == "TPO" and job.college_id not in {None, user.college_id}:
        raise HTTPException(status_code=404, detail="Job not found")
    return _job_response(job)


@router.put(
    "/{job_id}",
    response_model=JobRead,
    summary="Replace a job opening",
    description=(
        "TPOs may update only their college jobs; HR may update only global jobs. "
        "Status transitions are Draft/Active/Closed, with Expired derived from deadline."
    ),
    responses={
        403: {"description": "Job is outside the caller's management scope."},
        404: {"description": "Job does not exist."},
        422: {"description": "Invalid job data or status transition."},
    },
)
def update_job(
    job_id: int,
    job_data: JobCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO", "HR")),
) -> JobRead:
    job = db.query(Job).filter(Job.id == job_id).first()
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    return _save_job_update(
        job=job,
        job_data=job_data,
        supplied_fields=set(job_data.model_fields_set),
        user=user,
        db=db,
    )


@router.patch(
    "/{job_id}",
    response_model=JobRead,
    summary="Partially update a job opening",
    responses={
        403: {"description": "Job is outside the caller's management scope."},
        404: {"description": "Job does not exist."},
        422: {"description": "Invalid job data or status transition."},
    },
)
def patch_job(
    job_id: int,
    changes: JobPatch,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO", "HR")),
) -> JobRead:
    job = db.query(Job).filter(Job.id == job_id).first()
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    supplied_fields = set(changes.model_fields_set)
    if "target_college_ids" in supplied_fields and changes.target_college_ids is None:
        raise HTTPException(status_code=422, detail="targetCollegeIds cannot be null")
    current = {
        column.name: getattr(job, column.name)
        for column in Job.__table__.columns
    }
    current["status"] = job.status or "Active"
    current["target_college_ids"] = sorted(
        college.id for college in job.target_colleges
    )
    current.update(changes.model_dump(exclude_unset=True))
    job_data = JobCreate.model_validate(current)
    return _save_job_update(
        job=job,
        job_data=job_data,
        supplied_fields=supplied_fields,
        user=user,
        db=db,
    )


@router.post(
    "/{job_id}/publish",
    response_model=JobRead,
    summary="Publish a complete draft job",
)
def publish_job(
    job_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO", "HR")),
) -> JobRead:
    job = db.query(Job).filter(Job.id == job_id).first()
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    if _effective_status(job) != "Draft":
        raise HTTPException(status_code=422, detail="Only draft jobs can be published")
    return _transition_job(job=job, status_value="Active", user=user, db=db)


@router.post(
    "/{job_id}/close",
    response_model=JobRead,
    summary="Close an active job",
)
def close_job(
    job_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO", "HR")),
) -> JobRead:
    job = db.query(Job).filter(Job.id == job_id).first()
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    if _effective_status(job) != "Active":
        raise HTTPException(status_code=422, detail="Only active jobs can be closed")
    return _transition_job(job=job, status_value="Closed", user=user, db=db)


@router.post(
    "/{job_id}/reopen",
    response_model=JobRead,
    summary="Reopen a closed or expired job",
)
def reopen_job(
    job_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO", "HR")),
) -> JobRead:
    job = db.query(Job).filter(Job.id == job_id).first()
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    if _effective_status(job) not in {"Closed", "Expired"}:
        raise HTTPException(
            status_code=422, detail="Only closed or expired jobs can be reopened"
        )
    return _transition_job(job=job, status_value="Active", user=user, db=db)


@router.delete(
    "/{job_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete an authorized job opening",
    responses={
        403: {"description": "Job is outside the caller's management scope."},
        404: {"description": "Job does not exist."},
        409: {"description": "Job has applications and cannot be deleted."},
    },
)
def delete_job(
    job_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO", "HR")),
) -> None:
    job = db.query(Job).filter(Job.id == job_id).first()
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    _require_job_management_access(job, user)
    db.delete(job)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Job cannot be deleted while applications reference it",
        ) from None


@router.post(
    "/{job_id}/announce",
    summary="Announce a visible active job to students in the TPO's college",
)
def announce_job_to_students(
    job_id: int,
    payload: dict | None = Body(default=None),
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> dict[str, object]:
    if user.college_id is None:
        raise HTTPException(status_code=403, detail="TPO account has no assigned college")
    job = _visible_job_query(db, user).filter(Job.id == job_id).first()
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    if _effective_status(job) != "Active":
        raise HTTPException(status_code=422, detail="Only active jobs can be announced to students")

    students = (
        db.query(User)
        .filter(
            User.college_id == user.college_id,
            User.role == "Student",
            User.is_active.is_(True),
        )
        .all()
    )
    existing_recipients = {
        row[0]
        for row in db.query(Notification.recipient_user_id)
        .filter(
            Notification.linked_type == "job",
            Notification.linked_id == job.id,
        )
        .all()
    }
    custom_message = str(payload.get("message", "")).strip() if isinstance(payload, dict) else ""
    body_text = (
        custom_message
        or f"New opportunity: {job.title} at {job.company}. Apply before {job.deadline or 'the deadline'}."
    )
    notified = 0
    for student_user in students:
        if student_user.id in existing_recipients:
            continue
        create_notification(
            db,
            recipient_user_id=student_user.id,
            title=f"Job opportunity: {job.title}",
            message=body_text,
            notification_type="job",
            linked_type="job",
            linked_id=job.id,
        )
        notified += 1
    db.commit()
    return {
        "jobId": job.id,
        "notifiedCount": notified,
        "alreadyAnnounced": len(students) > 0 and notified == 0,
    }
