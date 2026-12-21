from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth import get_current_user, require_roles
from app.database import get_db
from app.models import (
    HRProfile,
    LiveProject,
    ProjectApplication,
    ProjectDeliverable,
    ProjectProgressUpdate,
    ProjectTask,
    ProjectTeamMember,
    Role,
    Student,
    StudentProfile,
    StudentProfileDetails,
    TPOProfile,
    User,
    UserRole,
)
from app.schemas.live_projects import (
    LiveProjectCreate,
    LiveProjectRead,
    LiveProjectStatus,
    LiveProjectUpdate,
    ProjectApplicationCreate,
    ProjectApplicationRead,
    ProjectDeliverableCreate,
    ProjectDeliverableRead,
    ProjectDeliverableReview,
    ProjectProgressCreate,
    ProjectProgressRead,
    ProjectTaskCreate,
    ProjectTaskRead,
    ProjectTaskUpdate,
    ProjectTeamMemberRead,
    ProjectTeamSelectionRequest,
    ProjectWorkspaceRead,
)
from app.services import notify


router = APIRouter(tags=["Live industry projects"])
Db = Annotated[Session, Depends(get_db)]
CurrentUser = Annotated[User, Depends(get_current_user)]
PartnerUser = Annotated[
    User, Depends(require_roles(Role.HR, Role.TPO, Role.ADMIN, UserRole.PLATFORM_ADMIN))
]


def _role(user: User) -> str:
    if user.role == UserRole.PLATFORM_ADMIN:
        return Role.ADMIN.value
    return str(getattr(user.role, "value", user.role))


def _student_for_user(db: Session, user: User) -> Student:
    student = db.query(Student).filter(Student.email.ilike(user.email)).first()
    if student is None:
        raise HTTPException(
            status_code=409,
            detail="Complete your student profile before applying to projects",
        )
    return student


def _is_owner(project: LiveProject, user: User) -> bool:
    return _role(user) == Role.ADMIN.value or project.owner_user_id == user.id


def _require_owner(project: LiveProject, user: User) -> None:
    if not _is_owner(project, user):
        raise HTTPException(status_code=403, detail="Only the project owner can manage this project")


def _member_for_user(
    db: Session, project_id: int, user: User
) -> ProjectTeamMember | None:
    return (
        db.query(ProjectTeamMember)
        .filter_by(project_id=project_id, student_user_id=user.id)
        .first()
    )


def _require_workspace_access(db: Session, project: LiveProject, user: User) -> None:
    if not _is_owner(project, user) and _member_for_user(db, project.id, user) is None:
        raise HTTPException(
            status_code=403,
            detail="Only the project owner and selected team members can access this workspace",
        )


def _college_id_for_user(db: Session, user: User) -> int | None:
    profile = db.query(StudentProfile).filter_by(user_id=user.id).first()
    if profile is not None:
        return profile.college_id
    student = db.query(Student).filter(Student.email.ilike(user.email)).first()
    return student.college_id if student else None


def _can_view_project(db: Session, project: LiveProject, user: User) -> bool:
    if _is_owner(project, user):
        return True
    role = _role(user)
    if project.status == "Draft":
        return False
    if role == Role.STUDENT.value:
        return project.college_id is None or project.college_id == _college_id_for_user(db, user)
    if role == Role.TPO.value:
        profile = db.query(TPOProfile).filter_by(user_id=user.id).first()
        return project.college_id is None or (
            profile is not None and project.college_id == profile.college_id
        )
    if role == Role.HR.value:
        profile = db.query(HRProfile).filter_by(user_id=user.id).first()
        return project.company_id is None or (
            profile is not None and project.company_id == profile.company_id
        )
    return role == Role.ADMIN.value


def _project_read(db: Session, project: LiveProject, user: User) -> LiveProjectRead:
    application_count = (
        db.query(ProjectApplication.id)
        .filter_by(project_id=project.id)
        .count()
    )
    team_count = (
        db.query(ProjectTeamMember.id)
        .filter_by(project_id=project.id)
        .count()
    )
    application = (
        db.query(ProjectApplication)
        .filter_by(project_id=project.id, student_user_id=user.id)
        .first()
        if _role(user) == Role.STUDENT.value
        else None
    )
    owner = db.get(User, project.owner_user_id)
    return LiveProjectRead(
        id=project.id,
        title=project.title,
        client_name=project.client_name,
        domain=project.domain,
        business_description=project.business_description,
        scope=project.scope,
        deliverables_summary=project.deliverables_summary,
        technologies=project.technologies or [],
        duration=project.duration,
        team_size=project.team_size,
        required_roles=project.required_roles or [],
        mentor_name=project.mentor_name,
        mentor_email=project.mentor_email,
        company_id=project.company_id,
        college_id=project.college_id,
        owner_user_id=project.owner_user_id,
        owner_name=owner.full_name if owner else None,
        status=project.status,
        completion_percentage=project.completion_percentage,
        deadline=project.deadline,
        created_at=project.created_at,
        updated_at=project.updated_at,
        application_count=application_count,
        team_count=team_count,
        my_application_status=application.status if application else None,
        is_team_member=_member_for_user(db, project.id, user) is not None,
        can_manage=_is_owner(project, user),
    )


def _application_read(
    db: Session, application: ProjectApplication, student: Student
) -> ProjectApplicationRead:
    profile = db.query(StudentProfileDetails).filter_by(user_id=application.student_user_id).first()
    details = profile.details if profile else {}
    skills = student.skills or []
    return ProjectApplicationRead(
        id=application.id,
        project_id=application.project_id,
        student_id=student.id,
        student_user_id=application.student_user_id,
        student_name=student.full_name,
        student_email=student.email,
        department=student.branch or "",
        graduation_year=student.graduation_year or "",
        cgpa=str(details.get("cgpa")) if details.get("cgpa") is not None else None,
        skills=", ".join(skills) if isinstance(skills, list) else str(skills),
        preferred_role=application.preferred_role,
        statement=application.statement,
        status=application.status,
        applied_at=application.applied_at,
        reviewed_at=application.reviewed_at,
    )


def _team_member_read(member: ProjectTeamMember, student: Student) -> ProjectTeamMemberRead:
    return ProjectTeamMemberRead(
        id=member.id,
        project_id=member.project_id,
        student_id=student.id,
        student_user_id=member.student_user_id,
        student_name=student.full_name,
        student_email=student.email,
        department=student.branch or "",
        graduation_year=student.graduation_year or "",
        role_title=member.role_title,
        joined_at=member.joined_at,
    )


def _task_read(db: Session, task: ProjectTask) -> ProjectTaskRead:
    student = db.get(Student, task.assigned_to_student_id) if task.assigned_to_student_id else None
    return ProjectTaskRead(
        id=task.id,
        project_id=task.project_id,
        title=task.title,
        description=task.description,
        assigned_to_student_id=task.assigned_to_student_id,
        assignee_name=student.full_name if student else None,
        status=task.status,
        priority=task.priority,
        due_date=task.due_date,
        created_by_user_id=task.created_by_user_id,
        created_at=task.created_at,
        updated_at=task.updated_at,
    )


def _progress_read(db: Session, update: ProjectProgressUpdate) -> ProjectProgressRead:
    author = db.get(User, update.author_user_id)
    return ProjectProgressRead(
        id=update.id,
        project_id=update.project_id,
        author_user_id=update.author_user_id,
        author_name=author.full_name if author else f"User #{update.author_user_id}",
        summary=update.summary,
        completion_percentage=update.completion_percentage,
        blockers=update.blockers,
        created_at=update.created_at,
    )


def _deliverable_read(db: Session, deliverable: ProjectDeliverable) -> ProjectDeliverableRead:
    submitter = db.get(User, deliverable.submitted_by_user_id)
    reviewer = db.get(User, deliverable.reviewed_by_user_id) if deliverable.reviewed_by_user_id else None
    return ProjectDeliverableRead(
        id=deliverable.id,
        project_id=deliverable.project_id,
        submitted_by_user_id=deliverable.submitted_by_user_id,
        submitted_by_name=submitter.full_name if submitter else f"User #{deliverable.submitted_by_user_id}",
        title=deliverable.title,
        description=deliverable.description,
        submission_url=deliverable.submission_url,
        status=deliverable.status,
        feedback=deliverable.feedback,
        reviewed_by_user_id=deliverable.reviewed_by_user_id,
        reviewed_by_name=reviewer.full_name if reviewer else None,
        submitted_at=deliverable.submitted_at,
        reviewed_at=deliverable.reviewed_at,
    )


@router.post("/api/live-projects", response_model=LiveProjectRead, status_code=status.HTTP_201_CREATED)
def create_live_project(payload: LiveProjectCreate, db: Db, user: PartnerUser) -> LiveProjectRead:
    role = _role(user)
    company = db.query(HRProfile).filter_by(user_id=user.id).first() if role == Role.HR.value else None
    college = db.query(TPOProfile).filter_by(user_id=user.id).first() if role == Role.TPO.value else None
    if role == Role.HR.value and company is None:
        raise HTTPException(status_code=403, detail="HR account has no linked company")
    if role == Role.TPO.value and college is None:
        raise HTTPException(status_code=403, detail="TPO account has no linked college")
    project = LiveProject(
        **payload.model_dump(),
        company_id=company.company_id if company else None,
        college_id=college.college_id if college else None,
        owner_user_id=user.id,
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return _project_read(db, project, user)


@router.get("/api/live-projects", response_model=list[LiveProjectRead])
def list_live_projects(
    db: Db,
    user: CurrentUser,
    search: str | None = Query(default=None, min_length=1, max_length=200),
    domain: str | None = Query(default=None, min_length=1, max_length=120),
    status_filter: LiveProjectStatus | None = Query(default=None, alias="status"),
) -> list[LiveProjectRead]:
    query = db.query(LiveProject)
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                LiveProject.title.ilike(term),
                LiveProject.client_name.ilike(term),
                LiveProject.domain.ilike(term),
                LiveProject.business_description.ilike(term),
            )
        )
    if domain:
        query = query.filter(LiveProject.domain.ilike(f"%{domain.strip()}%"))
    if status_filter:
        query = query.filter(LiveProject.status == status_filter)
    projects = query.order_by(LiveProject.created_at.desc(), LiveProject.id.desc()).all()
    return [_project_read(db, project, user) for project in projects if _can_view_project(db, project, user)]


@router.get("/api/live-projects/{project_id}", response_model=LiveProjectRead)
def get_live_project(project_id: int, db: Db, user: CurrentUser) -> LiveProjectRead:
    project = db.get(LiveProject, project_id)
    if project is None or not _can_view_project(db, project, user):
        raise HTTPException(status_code=404, detail="Live project not found")
    return _project_read(db, project, user)


@router.patch("/api/live-projects/{project_id}", response_model=LiveProjectRead)
def update_live_project(
    project_id: int, payload: LiveProjectUpdate, db: Db, user: PartnerUser
) -> LiveProjectRead:
    project = db.get(LiveProject, project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Live project not found")
    _require_owner(project, user)
    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        if value is not None or field in {"mentor_name", "mentor_email", "deadline"}:
            setattr(project, field, value)
    db.commit()
    db.refresh(project)
    return _project_read(db, project, user)


@router.post("/api/live-projects/{project_id}/publish", response_model=LiveProjectRead)
def publish_live_project(project_id: int, db: Db, user: PartnerUser) -> LiveProjectRead:
    project = db.get(LiveProject, project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Live project not found")
    _require_owner(project, user)
    if project.status not in {"Draft", "Archived"}:
        raise HTTPException(status_code=409, detail="Only draft or archived projects can be published")
    project.status = "Published"
    db.commit()
    db.refresh(project)
    return _project_read(db, project, user)


@router.post(
    "/api/live-projects/{project_id}/applications",
    response_model=ProjectApplicationRead,
    status_code=status.HTTP_201_CREATED,
)
def apply_to_live_project(
    project_id: int, payload: ProjectApplicationCreate, db: Db,
    user: Annotated[User, Depends(require_roles(Role.STUDENT))],
) -> ProjectApplicationRead:
    student = _student_for_user(db, user)
    project = db.get(LiveProject, project_id)
    if project is None or not _can_view_project(db, project, user):
        raise HTTPException(status_code=404, detail="Live project not found")
    if project.status not in {"Published", "In Progress"}:
        raise HTTPException(status_code=409, detail="This project is not accepting applications")
    if project.deadline is not None and project.deadline < date.today():
        raise HTTPException(status_code=409, detail="The application deadline for this project has passed")
    application = ProjectApplication(
        project_id=project.id, student_id=student.id, student_user_id=user.id,
        preferred_role=payload.preferred_role, statement=payload.statement,
    )
    db.add(application)
    try:
        db.flush()
        notify(
            db, project.owner_user_id, "New live project application",
            f"{student.full_name} applied to live project \"{project.title}\".",
            "live_project", "live_project", project.id,
        )
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="You have already applied to this project") from None
    db.refresh(application)
    return _application_read(db, application, student)


@router.get("/api/live-projects/{project_id}/applications", response_model=list[ProjectApplicationRead])
def list_project_applications(project_id: int, db: Db, user: CurrentUser) -> list[ProjectApplicationRead]:
    project = db.get(LiveProject, project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Live project not found")
    if _is_owner(project, user):
        query = db.query(ProjectApplication, Student).join(
            Student, ProjectApplication.student_id == Student.id
        ).filter(ProjectApplication.project_id == project.id)
    elif _role(user) == Role.STUDENT.value:
        query = db.query(ProjectApplication, Student).join(
            Student, ProjectApplication.student_id == Student.id
        ).filter(
            ProjectApplication.project_id == project.id,
            ProjectApplication.student_user_id == user.id,
        )
    else:
        raise HTTPException(status_code=403, detail="You do not have permission to view applications")
    rows = query.order_by(ProjectApplication.applied_at.desc()).all()
    return [_application_read(db, application, student) for application, student in rows]


@router.post("/api/live-projects/{project_id}/teams", response_model=list[ProjectTeamMemberRead])
def select_project_team(
    project_id: int, payload: ProjectTeamSelectionRequest, db: Db, user: PartnerUser
) -> list[ProjectTeamMemberRead]:
    project = db.get(LiveProject, project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Live project not found")
    _require_owner(project, user)
    ids = [member.student_id for member in payload.members]
    if len(set(ids)) != len(ids):
        raise HTTPException(status_code=422, detail="Duplicate student IDs in team selection")
    current = {
        row.student_id: row for row in db.query(ProjectTeamMember).filter_by(project_id=project.id).all()
    }
    if len(current) + sum(student_id not in current for student_id in ids) > project.team_size:
        raise HTTPException(status_code=409, detail="Team selection exceeds the project team size")
    for item in payload.members:
        student = db.get(Student, item.student_id)
        if student is None:
            raise HTTPException(status_code=404, detail=f"Student #{item.student_id} not found")
        student_user = db.query(User).filter(User.email.ilike(student.email)).first()
        if student_user is None:
            raise HTTPException(status_code=422, detail="Selected student has no user account")
        member = current.get(student.id)
        if member:
            member.role_title = item.role_title
        else:
            db.add(ProjectTeamMember(
                project_id=project.id,
                student_id=student.id,
                student_user_id=student_user.id,
                role_title=item.role_title,
            ))
        application = db.query(ProjectApplication).filter_by(
            project_id=project.id, student_id=student.id
        ).first()
        if application:
            application.status = "Selected"
    if project.status == "Published":
        project.status = "In Progress"
    db.commit()
    rows = db.query(ProjectTeamMember, Student).join(
        Student, ProjectTeamMember.student_id == Student.id
    ).filter(ProjectTeamMember.project_id == project.id).all()
    return [_team_member_read(member, student) for member, student in rows]


@router.get("/api/live-projects/{project_id}/workspace", response_model=ProjectWorkspaceRead)
def get_project_workspace(project_id: int, db: Db, user: CurrentUser) -> ProjectWorkspaceRead:
    project = db.get(LiveProject, project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Live project not found")
    _require_workspace_access(db, project, user)
    team_rows = db.query(ProjectTeamMember, Student).join(
        Student, ProjectTeamMember.student_id == Student.id
    ).filter(ProjectTeamMember.project_id == project.id).all()
    tasks = db.query(ProjectTask).filter_by(project_id=project.id).order_by(
        ProjectTask.created_at.desc(), ProjectTask.id.desc()
    ).all()
    updates = db.query(ProjectProgressUpdate).filter_by(project_id=project.id).order_by(
        ProjectProgressUpdate.created_at.desc(), ProjectProgressUpdate.id.desc()
    ).all()
    deliverables = db.query(ProjectDeliverable).filter_by(project_id=project.id).order_by(
        ProjectDeliverable.submitted_at.desc(), ProjectDeliverable.id.desc()
    ).all()
    return ProjectWorkspaceRead(
        project=_project_read(db, project, user),
        team=[_team_member_read(member, student) for member, student in team_rows],
        tasks=[_task_read(db, task) for task in tasks],
        progress_updates=[_progress_read(db, item) for item in updates],
        deliverables=[_deliverable_read(db, item) for item in deliverables],
    )


@router.post("/api/project-tasks", response_model=ProjectTaskRead, status_code=status.HTTP_201_CREATED)
def create_project_task(payload: ProjectTaskCreate, db: Db, user: PartnerUser) -> ProjectTaskRead:
    project = db.get(LiveProject, payload.project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Live project not found")
    _require_owner(project, user)
    if payload.assigned_to_student_id is not None and db.query(ProjectTeamMember.id).filter_by(
        project_id=project.id, student_id=payload.assigned_to_student_id
    ).first() is None:
        raise HTTPException(status_code=422, detail="Assigned student must be on the project team")
    task = ProjectTask(
        project_id=project.id, title=payload.title, description=payload.description,
        assigned_to_student_id=payload.assigned_to_student_id, priority=payload.priority,
        due_date=payload.due_date, created_by_user_id=user.id,
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return _task_read(db, task)


@router.patch("/api/project-tasks/{task_id}", response_model=ProjectTaskRead)
def update_project_task(task_id: int, payload: ProjectTaskUpdate, db: Db, user: CurrentUser) -> ProjectTaskRead:
    task = db.get(ProjectTask, task_id)
    if task is None:
        raise HTTPException(status_code=404, detail="Project task not found")
    project = db.get(LiveProject, task.project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Live project not found")
    owner = _is_owner(project, user)
    if not owner and _member_for_user(db, project.id, user) is None:
        raise HTTPException(status_code=403, detail="Only owners and team members can update project tasks")
    updates = payload.model_dump(exclude_unset=True)
    if not owner and set(updates) - {"status"}:
        raise HTTPException(status_code=403, detail="Team members may only update task status")
    if updates.get("assigned_to_student_id") is not None and db.query(ProjectTeamMember.id).filter_by(
        project_id=project.id, student_id=updates["assigned_to_student_id"]
    ).first() is None:
        raise HTTPException(status_code=422, detail="Assignee must be on the project team")
    for field, value in updates.items():
        setattr(task, field, value)
    db.commit()
    db.refresh(task)
    return _task_read(db, task)


@router.post("/api/project-progress", response_model=ProjectProgressRead, status_code=status.HTTP_201_CREATED)
def create_progress_update(payload: ProjectProgressCreate, db: Db, user: CurrentUser) -> ProjectProgressRead:
    project = db.get(LiveProject, payload.project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Live project not found")
    _require_workspace_access(db, project, user)
    update = ProjectProgressUpdate(
        project_id=project.id, author_user_id=user.id, summary=payload.summary,
        completion_percentage=payload.completion_percentage, blockers=payload.blockers,
    )
    db.add(update)
    project.completion_percentage = payload.completion_percentage
    if project.status == "Published" and payload.completion_percentage > 0:
        project.status = "In Progress"
    db.commit()
    db.refresh(update)
    return _progress_read(db, update)


@router.post("/api/project-deliverables", response_model=ProjectDeliverableRead, status_code=status.HTTP_201_CREATED)
def submit_deliverable(payload: ProjectDeliverableCreate, db: Db, user: CurrentUser) -> ProjectDeliverableRead:
    project = db.get(LiveProject, payload.project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Live project not found")
    _require_workspace_access(db, project, user)
    deliverable = ProjectDeliverable(
        project_id=project.id, submitted_by_user_id=user.id, title=payload.title,
        description=payload.description, submission_url=payload.submission_url,
    )
    db.add(deliverable)
    db.commit()
    db.refresh(deliverable)
    return _deliverable_read(db, deliverable)


@router.post("/api/project-deliverables/{deliverable_id}/review", response_model=ProjectDeliverableRead)
def review_deliverable(
    deliverable_id: int, payload: ProjectDeliverableReview, db: Db, user: PartnerUser
) -> ProjectDeliverableRead:
    deliverable = db.get(ProjectDeliverable, deliverable_id)
    if deliverable is None:
        raise HTTPException(status_code=404, detail="Project deliverable not found")
    project = db.get(LiveProject, deliverable.project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Live project not found")
    _require_owner(project, user)
    deliverable.status = payload.status
    deliverable.feedback = payload.feedback
    deliverable.reviewed_by_user_id = user.id
    db.commit()
    db.refresh(deliverable)
    if deliverable.status == "Approved":
        pending = db.query(ProjectDeliverable.id).filter(
            ProjectDeliverable.project_id == project.id,
            ProjectDeliverable.status != "Approved",
        ).first()
        if pending is None:
            project.status = "Completed"
            project.completion_percentage = 100
            db.commit()
    return _deliverable_read(db, deliverable)
