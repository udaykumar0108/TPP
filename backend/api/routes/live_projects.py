"""Module 17: Live Industry Projects Management."""

from datetime import date, datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from backend.api.dependencies import get_current_user, get_db, require_roles
from backend.api.routes.notifications import create_notification
from backend.models import (
    LiveProject,
    ProjectApplication,
    ProjectDeliverable,
    ProjectProgressUpdate,
    ProjectTask,
    ProjectTeamMember,
    Student,
    User,
)
from backend.schemas import (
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

router = APIRouter(tags=["live industry projects"])


def _student_for_user(db: Session, user: User) -> Student:
    student = db.query(Student).filter(Student.email.ilike(user.email)).first()
    if student is None or student.status != "Active":
        raise HTTPException(status_code=403, detail="Active student profile not found")
    return student


def _is_partner_owner(project: LiveProject, user: User) -> bool:
    if user.role == "PlatformAdmin":
        return True
    if project.owner_user_id == user.id:
        return True
    if user.role == "HR" and user.company_id is not None and project.company_id == user.company_id:
        return True
    if user.role == "TPO" and user.college_id is not None and project.college_id == user.college_id:
        return True
    return False


def _require_project_owner(project: LiveProject, user: User) -> None:
    if user.role not in {"HR", "TPO", "PlatformAdmin"} or not _is_partner_owner(project, user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the owning partner can manage this live project",
        )


def _participant_record(db: Session, project_id: int, user: User) -> ProjectTeamMember | None:
    if user.role != "Student":
        return None
    return (
        db.query(ProjectTeamMember)
        .filter(
            ProjectTeamMember.project_id == project_id,
            ProjectTeamMember.student_user_id == user.id,
        )
        .first()
    )


def _require_workspace_access(db: Session, project: LiveProject, user: User) -> None:
    if _is_partner_owner(project, user):
        return
    if _participant_record(db, project.id, user) is not None:
        return
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Only project owners and selected team participants can access this workspace",
    )


def _can_view_project(project: LiveProject, user: User) -> bool:
    if _is_partner_owner(project, user):
        return True
    if user.role == "Student":
        if project.status not in {"Published", "In Progress", "Completed"}:
            return False
        return project.college_id in {None, user.college_id}
    if user.role == "TPO":
        return project.status != "Draft" and project.college_id in {None, user.college_id}
    if user.role == "HR":
        return project.status != "Draft" and project.company_id == user.company_id
    return False


def _project_read(db: Session, project: LiveProject, user: User) -> LiveProjectRead:
    app_count = (
        db.query(ProjectApplication)
        .filter(ProjectApplication.project_id == project.id)
        .count()
    )
    team_count = (
        db.query(ProjectTeamMember)
        .filter(ProjectTeamMember.project_id == project.id)
        .count()
    )
    my_app_status = None
    is_member = False
    if user.role == "Student":
        app = (
            db.query(ProjectApplication)
            .filter(
                ProjectApplication.project_id == project.id,
                ProjectApplication.student_user_id == user.id,
            )
            .first()
        )
        my_app_status = app.status if app else None
        is_member = _participant_record(db, project.id, user) is not None
    owner = project.owner or db.query(User).filter(User.id == project.owner_user_id).first()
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
        application_count=app_count,
        team_count=team_count,
        my_application_status=my_app_status,
        is_team_member=is_member,
        can_manage=_is_partner_owner(project, user),
    )


def _application_read(
    application: ProjectApplication, student: Student
) -> ProjectApplicationRead:
    return ProjectApplicationRead(
        id=application.id,
        project_id=application.project_id,
        student_id=application.student_id,
        student_user_id=application.student_user_id,
        student_name=student.full_name,
        student_email=student.email,
        department=student.department,
        graduation_year=student.graduation_year,
        cgpa=student.cgpa,
        skills=student.skills,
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
        student_id=member.student_id,
        student_user_id=member.student_user_id,
        student_name=student.full_name,
        student_email=student.email,
        department=student.department,
        graduation_year=student.graduation_year,
        role_title=member.role_title,
        joined_at=member.joined_at,
    )


def _task_read(db: Session, task: ProjectTask) -> ProjectTaskRead:
    assignee = (
        db.query(Student).filter(Student.id == task.assigned_to_student_id).first()
        if task.assigned_to_student_id is not None
        else None
    )
    return ProjectTaskRead(
        id=task.id,
        project_id=task.project_id,
        title=task.title,
        description=task.description,
        assigned_to_student_id=task.assigned_to_student_id,
        assignee_name=assignee.full_name if assignee else None,
        status=task.status,
        priority=task.priority,
        due_date=task.due_date,
        created_by_user_id=task.created_by_user_id,
        created_at=task.created_at,
        updated_at=task.updated_at,
    )


def _progress_read(db: Session, update: ProjectProgressUpdate) -> ProjectProgressRead:
    author = db.query(User).filter(User.id == update.author_user_id).first()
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
    submitter = db.query(User).filter(User.id == deliverable.submitted_by_user_id).first()
    reviewer = (
        db.query(User).filter(User.id == deliverable.reviewed_by_user_id).first()
        if deliverable.reviewed_by_user_id is not None
        else None
    )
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


@router.post(
    "/api/live-projects",
    response_model=LiveProjectRead,
    status_code=status.HTTP_201_CREATED,
)
def create_live_project(
    payload: LiveProjectCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("HR", "TPO", "PlatformAdmin")),
) -> LiveProjectRead:
    if user.role == "HR" and user.company_id is None:
        raise HTTPException(status_code=403, detail="HR account has no linked company")
    if user.role == "TPO" and user.college_id is None:
        raise HTTPException(status_code=403, detail="TPO account has no linked college")

    project = LiveProject(
        **payload.model_dump(),
        company_id=user.company_id if user.role == "HR" else None,
        college_id=user.college_id if user.role == "TPO" else None,
        owner_user_id=user.id,
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return _project_read(db, project, user)


@router.get("/api/live-projects", response_model=list[LiveProjectRead])
def list_live_projects(
    search: str | None = Query(default=None, min_length=1, max_length=200),
    domain: str | None = Query(default=None, min_length=1, max_length=120),
    status_filter: LiveProjectStatus | None = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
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
    if status_filter is not None:
        query = query.filter(LiveProject.status == status_filter)

    records = query.order_by(LiveProject.created_at.desc(), LiveProject.id.desc()).all()
    visible = [project for project in records if _can_view_project(project, user)]
    return [_project_read(db, project, user) for project in visible]


@router.get("/api/live-projects/{project_id}", response_model=LiveProjectRead)
def get_live_project(
    project_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> LiveProjectRead:
    project = db.query(LiveProject).filter(LiveProject.id == project_id).first()
    if project is None or not _can_view_project(project, user):
        raise HTTPException(status_code=404, detail="Live project not found")
    return _project_read(db, project, user)


@router.patch("/api/live-projects/{project_id}", response_model=LiveProjectRead)
def update_live_project(
    project_id: int,
    payload: LiveProjectUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("HR", "TPO", "PlatformAdmin")),
) -> LiveProjectRead:
    project = db.query(LiveProject).filter(LiveProject.id == project_id).first()
    if project is None:
        raise HTTPException(status_code=404, detail="Live project not found")
    _require_project_owner(project, user)

    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        setattr(project, field, value)
    db.commit()
    db.refresh(project)
    return _project_read(db, project, user)


@router.post("/api/live-projects/{project_id}/publish", response_model=LiveProjectRead)
def publish_live_project(
    project_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("HR", "TPO", "PlatformAdmin")),
) -> LiveProjectRead:
    project = db.query(LiveProject).filter(LiveProject.id == project_id).first()
    if project is None:
        raise HTTPException(status_code=404, detail="Live project not found")
    _require_project_owner(project, user)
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
    project_id: int,
    payload: ProjectApplicationCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Student")),
) -> ProjectApplicationRead:
    student = _student_for_user(db, user)
    project = db.query(LiveProject).filter(LiveProject.id == project_id).first()
    if project is None or not _can_view_project(project, user):
        raise HTTPException(status_code=404, detail="Live project not found")
    if project.status not in {"Published", "In Progress"}:
        raise HTTPException(status_code=409, detail="This project is not accepting applications")
    if project.deadline is not None and project.deadline < date.today():
        raise HTTPException(status_code=409, detail="The application deadline for this project has passed")

    application = ProjectApplication(
        project_id=project.id,
        student_id=student.id,
        student_user_id=user.id,
        preferred_role=payload.preferred_role,
        statement=payload.statement,
        status="Pending",
    )
    db.add(application)
    try:
        db.flush()
        create_notification(
            db,
            recipient_user_id=project.owner_user_id,
            title="New live project application",
            message=f"{student.full_name} applied to live project \"{project.title}\".",
            notification_type="live_project",
            linked_type="live_project",
            linked_id=project.id,
        )
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="You have already applied to this project") from None
    db.refresh(application)
    return _application_read(application, student)


@router.get(
    "/api/live-projects/{project_id}/applications",
    response_model=list[ProjectApplicationRead],
)
def list_project_applications(
    project_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[ProjectApplicationRead]:
    project = db.query(LiveProject).filter(LiveProject.id == project_id).first()
    if project is None:
        raise HTTPException(status_code=404, detail="Live project not found")
    if _is_partner_owner(project, user):
        rows = (
            db.query(ProjectApplication, Student)
            .join(Student, ProjectApplication.student_id == Student.id)
            .filter(ProjectApplication.project_id == project.id)
            .order_by(ProjectApplication.applied_at.desc())
            .all()
        )
        return [_application_read(app, student) for app, student in rows]
    if user.role == "Student":
        rows = (
            db.query(ProjectApplication, Student)
            .join(Student, ProjectApplication.student_id == Student.id)
            .filter(
                ProjectApplication.project_id == project.id,
                ProjectApplication.student_user_id == user.id,
            )
            .all()
        )
        return [_application_read(app, student) for app, student in rows]
    raise HTTPException(status_code=403, detail="You do not have permission to view applications")


@router.post(
    "/api/live-projects/{project_id}/teams",
    response_model=list[ProjectTeamMemberRead],
)
def select_project_team(
    project_id: int,
    payload: ProjectTeamSelectionRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("HR", "TPO", "PlatformAdmin")),
) -> list[ProjectTeamMemberRead]:
    project = db.query(LiveProject).filter(LiveProject.id == project_id).first()
    if project is None:
        raise HTTPException(status_code=404, detail="Live project not found")
    _require_project_owner(project, user)

    existing_count = (
        db.query(ProjectTeamMember)
        .filter(ProjectTeamMember.project_id == project.id)
        .count()
    )
    requested_ids = [item.student_id for item in payload.members]
    if len(set(requested_ids)) != len(requested_ids):
        raise HTTPException(status_code=422, detail="Duplicate student IDs in team selection")

    existing_members = {
        row.student_id: row
        for row in db.query(ProjectTeamMember)
        .filter(
            ProjectTeamMember.project_id == project.id,
            ProjectTeamMember.student_id.in_(requested_ids),
        )
        .all()
    }
    net_new = len([sid for sid in requested_ids if sid not in existing_members])
    if existing_count + net_new > project.team_size:
        raise HTTPException(
            status_code=409,
            detail=f"Team selection exceeds maximum team size of {project.team_size}",
        )

    now = datetime.now(timezone.utc)
    for item in payload.members:
        student = db.query(Student).filter(Student.id == item.student_id).first()
        if student is None:
            raise HTTPException(status_code=404, detail=f"Student #{item.student_id} not found")
        student_user = (
            db.query(User)
            .filter(User.email.ilike(student.email), User.role == "Student")
            .first()
        )
        if student_user is None:
            raise HTTPException(
                status_code=422,
                detail=f"Student {student.full_name} does not have an active user account",
            )
        if item.student_id in existing_members:
            existing_members[item.student_id].role_title = item.role_title
        else:
            db.add(
                ProjectTeamMember(
                    project_id=project.id,
                    student_id=student.id,
                    student_user_id=student_user.id,
                    role_title=item.role_title,
                )
            )
            create_notification(
                db,
                recipient_user_id=student_user.id,
                title=f"Selected for {project.title}",
                message=f"You were selected as {item.role_title} on live project \"{project.title}\".",
                notification_type="live_project",
                linked_type="live_project",
                linked_id=project.id,
            )
        application = (
            db.query(ProjectApplication)
            .filter(
                ProjectApplication.project_id == project.id,
                ProjectApplication.student_id == student.id,
            )
            .first()
        )
        if application is not None:
            application.status = "Selected"
            application.reviewed_at = now

    if project.status == "Published":
        project.status = "In Progress"
    db.commit()

    rows = (
        db.query(ProjectTeamMember, Student)
        .join(Student, ProjectTeamMember.student_id == Student.id)
        .filter(ProjectTeamMember.project_id == project.id)
        .order_by(ProjectTeamMember.joined_at.asc())
        .all()
    )
    return [_team_member_read(member, student) for member, student in rows]


@router.get("/api/live-projects/{project_id}/workspace", response_model=ProjectWorkspaceRead)
def get_project_workspace(
    project_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> ProjectWorkspaceRead:
    project = db.query(LiveProject).filter(LiveProject.id == project_id).first()
    if project is None:
        raise HTTPException(status_code=404, detail="Live project not found")
    _require_workspace_access(db, project, user)

    team_rows = (
        db.query(ProjectTeamMember, Student)
        .join(Student, ProjectTeamMember.student_id == Student.id)
        .filter(ProjectTeamMember.project_id == project.id)
        .order_by(ProjectTeamMember.joined_at.asc())
        .all()
    )
    tasks = (
        db.query(ProjectTask)
        .filter(ProjectTask.project_id == project.id)
        .order_by(ProjectTask.created_at.desc(), ProjectTask.id.desc())
        .all()
    )
    updates = (
        db.query(ProjectProgressUpdate)
        .filter(ProjectProgressUpdate.project_id == project.id)
        .order_by(ProjectProgressUpdate.created_at.desc(), ProjectProgressUpdate.id.desc())
        .all()
    )
    deliverables = (
        db.query(ProjectDeliverable)
        .filter(ProjectDeliverable.project_id == project.id)
        .order_by(ProjectDeliverable.submitted_at.desc(), ProjectDeliverable.id.desc())
        .all()
    )
    return ProjectWorkspaceRead(
        project=_project_read(db, project, user),
        team=[_team_member_read(member, student) for member, student in team_rows],
        tasks=[_task_read(db, task) for task in tasks],
        progress_updates=[_progress_read(db, item) for item in updates],
        deliverables=[_deliverable_read(db, item) for item in deliverables],
    )


@router.post(
    "/api/project-tasks",
    response_model=ProjectTaskRead,
    status_code=status.HTTP_201_CREATED,
)
def create_project_task(
    payload: ProjectTaskCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("HR", "TPO", "PlatformAdmin")),
) -> ProjectTaskRead:
    project = db.query(LiveProject).filter(LiveProject.id == payload.project_id).first()
    if project is None:
        raise HTTPException(status_code=404, detail="Live project not found")
    _require_project_owner(project, user)

    if payload.assigned_to_student_id is not None:
        member = (
            db.query(ProjectTeamMember)
            .filter(
                ProjectTeamMember.project_id == project.id,
                ProjectTeamMember.student_id == payload.assigned_to_student_id,
            )
            .first()
        )
        if member is None:
            raise HTTPException(
                status_code=422,
                detail="Assigned student must be a selected member of this project team",
            )

    task = ProjectTask(
        project_id=project.id,
        title=payload.title,
        description=payload.description,
        assigned_to_student_id=payload.assigned_to_student_id,
        priority=payload.priority,
        due_date=payload.due_date,
        status="To Do",
        created_by_user_id=user.id,
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return _task_read(db, task)


@router.patch("/api/project-tasks/{task_id}", response_model=ProjectTaskRead)
def update_project_task(
    task_id: int,
    payload: ProjectTaskUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> ProjectTaskRead:
    task = db.query(ProjectTask).filter(ProjectTask.id == task_id).first()
    if task is None:
        raise HTTPException(status_code=404, detail="Project task not found")
    project = db.query(LiveProject).filter(LiveProject.id == task.project_id).first()
    if project is None:
        raise HTTPException(status_code=404, detail="Live project not found")

    is_owner = _is_partner_owner(project, user)
    participant = _participant_record(db, project.id, user)
    if not is_owner and participant is None:
        raise HTTPException(
            status_code=403,
            detail="Only project owners and team participants can update tasks",
        )

    updates = payload.model_dump(exclude_unset=True)
    if not is_owner:
        forbidden = set(updates.keys()) - {"status"}
        if forbidden:
            raise HTTPException(
                status_code=403,
                detail="Team participants may only update task status",
            )
    if "assigned_to_student_id" in updates and updates["assigned_to_student_id"] is not None:
        member = (
            db.query(ProjectTeamMember)
            .filter(
                ProjectTeamMember.project_id == project.id,
                ProjectTeamMember.student_id == updates["assigned_to_student_id"],
            )
            .first()
        )
        if member is None:
            raise HTTPException(
                status_code=422,
                detail="Assigned student must be a selected member of this project team",
            )

    for field, value in updates.items():
        setattr(task, field, value)
    db.commit()
    db.refresh(task)
    return _task_read(db, task)


@router.post(
    "/api/project-progress",
    response_model=ProjectProgressRead,
    status_code=status.HTTP_201_CREATED,
)
def create_progress_update(
    payload: ProjectProgressCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> ProjectProgressRead:
    project = db.query(LiveProject).filter(LiveProject.id == payload.project_id).first()
    if project is None:
        raise HTTPException(status_code=404, detail="Live project not found")
    _require_workspace_access(db, project, user)

    update = ProjectProgressUpdate(
        project_id=project.id,
        author_user_id=user.id,
        summary=payload.summary,
        completion_percentage=payload.completion_percentage,
        blockers=payload.blockers,
    )
    db.add(update)
    project.completion_percentage = payload.completion_percentage
    if project.status == "Published" and payload.completion_percentage > 0:
        project.status = "In Progress"
    db.commit()
    db.refresh(update)
    return _progress_read(db, update)


@router.post(
    "/api/project-deliverables",
    response_model=ProjectDeliverableRead,
    status_code=status.HTTP_201_CREATED,
)
def submit_deliverable(
    payload: ProjectDeliverableCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> ProjectDeliverableRead:
    project = db.query(LiveProject).filter(LiveProject.id == payload.project_id).first()
    if project is None:
        raise HTTPException(status_code=404, detail="Live project not found")
    _require_workspace_access(db, project, user)

    deliverable = ProjectDeliverable(
        project_id=project.id,
        submitted_by_user_id=user.id,
        title=payload.title,
        description=payload.description,
        submission_url=payload.submission_url,
        status="Submitted",
    )
    db.add(deliverable)
    db.flush()
    if project.owner_user_id != user.id:
        create_notification(
            db,
            recipient_user_id=project.owner_user_id,
            title="New project deliverable submitted",
            message=f"{user.full_name} submitted \"{payload.title}\" for \"{project.title}\".",
            notification_type="live_project",
            linked_type="live_project",
            linked_id=project.id,
        )
    db.commit()
    db.refresh(deliverable)
    return _deliverable_read(db, deliverable)


@router.post(
    "/api/project-deliverables/{deliverable_id}/review",
    response_model=ProjectDeliverableRead,
)
def review_deliverable(
    deliverable_id: int,
    payload: ProjectDeliverableReview,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("HR", "TPO", "PlatformAdmin")),
) -> ProjectDeliverableRead:
    deliverable = (
        db.query(ProjectDeliverable)
        .filter(ProjectDeliverable.id == deliverable_id)
        .first()
    )
    if deliverable is None:
        raise HTTPException(status_code=404, detail="Deliverable not found")
    project = db.query(LiveProject).filter(LiveProject.id == deliverable.project_id).first()
    if project is None:
        raise HTTPException(status_code=404, detail="Live project not found")
    _require_project_owner(project, user)

    deliverable.status = payload.status
    deliverable.feedback = payload.feedback
    deliverable.reviewed_by_user_id = user.id
    deliverable.reviewed_at = datetime.now(timezone.utc)
    if payload.status == "Approved" and project.completion_percentage == 100:
        project.status = "Completed"
    create_notification(
        db,
        recipient_user_id=deliverable.submitted_by_user_id,
        title=f"Deliverable {payload.status}",
        message=f"Your submission \"{deliverable.title}\" was marked {payload.status}.",
        notification_type="live_project",
        linked_type="live_project",
        linked_id=project.id,
    )
    db.commit()
    db.refresh(deliverable)
    return _deliverable_read(db, deliverable)
