from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel


class CamelModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


LiveProjectStatus = Literal["Draft", "Published", "In Progress", "Completed", "Archived"]
ProjectApplicationStatus = Literal["Pending", "Selected", "Rejected", "Withdrawn"]
ProjectTaskStatus = Literal["To Do", "In Progress", "In Review", "Done"]
ProjectTaskPriority = Literal["Low", "Medium", "High"]
ProjectDeliverableStatus = Literal["Submitted", "Approved", "Changes Requested", "Rejected"]


class LiveProjectCreate(CamelModel):
    title: str = Field(min_length=2, max_length=200)
    client_name: str = Field(min_length=2, max_length=150)
    domain: str = Field(min_length=2, max_length=120)
    business_description: str = Field(min_length=2)
    scope: str = Field(min_length=2)
    deliverables_summary: str = Field(min_length=2)
    technologies: list[str] = Field(default_factory=list)
    duration: str = Field(min_length=1, max_length=80)
    team_size: int = Field(default=4, ge=1, le=50)
    required_roles: list[str] = Field(default_factory=list)
    mentor_name: str | None = Field(default=None, max_length=150)
    mentor_email: str | None = Field(default=None, max_length=255)
    deadline: date | None = None
    status: LiveProjectStatus = "Draft"


class LiveProjectUpdate(CamelModel):
    title: str | None = Field(default=None, min_length=2, max_length=200)
    client_name: str | None = Field(default=None, min_length=2, max_length=150)
    domain: str | None = Field(default=None, min_length=2, max_length=120)
    business_description: str | None = Field(default=None, min_length=2)
    scope: str | None = Field(default=None, min_length=2)
    deliverables_summary: str | None = Field(default=None, min_length=2)
    technologies: list[str] | None = None
    duration: str | None = Field(default=None, min_length=1, max_length=80)
    team_size: int | None = Field(default=None, ge=1, le=50)
    required_roles: list[str] | None = None
    mentor_name: str | None = Field(default=None, max_length=150)
    mentor_email: str | None = Field(default=None, max_length=255)
    deadline: date | None = None
    status: LiveProjectStatus | None = None
    completion_percentage: int | None = Field(default=None, ge=0, le=100)


class LiveProjectRead(CamelModel):
    id: int
    title: str
    client_name: str
    domain: str
    business_description: str
    scope: str
    deliverables_summary: str
    technologies: list[str]
    duration: str
    team_size: int
    required_roles: list[str]
    mentor_name: str | None
    mentor_email: str | None
    company_id: int | None
    college_id: int | None
    owner_user_id: int
    owner_name: str | None
    status: LiveProjectStatus
    completion_percentage: int
    deadline: date | None
    created_at: datetime
    updated_at: datetime
    application_count: int
    team_count: int
    my_application_status: ProjectApplicationStatus | None
    is_team_member: bool
    can_manage: bool


class ProjectApplicationCreate(CamelModel):
    preferred_role: str | None = Field(default=None, max_length=100)
    statement: str | None = Field(default=None, max_length=5000)


class ProjectApplicationRead(CamelModel):
    id: int
    project_id: int
    student_id: int
    student_user_id: int
    student_name: str
    student_email: str
    department: str
    graduation_year: str
    cgpa: str | None
    skills: str | None
    preferred_role: str | None
    statement: str | None
    status: ProjectApplicationStatus
    applied_at: datetime
    reviewed_at: datetime | None


class ProjectTeamSelectionItem(CamelModel):
    student_id: int
    role_title: str = Field(min_length=1, max_length=100)


class ProjectTeamSelectionRequest(CamelModel):
    members: list[ProjectTeamSelectionItem]


class ProjectTeamMemberRead(CamelModel):
    id: int
    project_id: int
    student_id: int
    student_user_id: int
    student_name: str
    student_email: str
    department: str
    graduation_year: str
    role_title: str
    joined_at: datetime


class ProjectTaskCreate(CamelModel):
    project_id: int
    title: str = Field(min_length=1, max_length=200)
    description: str | None = None
    assigned_to_student_id: int | None = None
    priority: ProjectTaskPriority = "Medium"
    due_date: date | None = None


class ProjectTaskUpdate(CamelModel):
    status: ProjectTaskStatus | None = None
    assigned_to_student_id: int | None = None
    priority: ProjectTaskPriority | None = None
    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = None
    due_date: date | None = None


class ProjectTaskRead(CamelModel):
    id: int
    project_id: int
    title: str
    description: str | None
    assigned_to_student_id: int | None
    assignee_name: str | None
    status: ProjectTaskStatus
    priority: ProjectTaskPriority
    due_date: date | None
    created_by_user_id: int
    created_at: datetime
    updated_at: datetime


class ProjectProgressCreate(CamelModel):
    project_id: int
    summary: str = Field(min_length=1, max_length=5000)
    completion_percentage: int = Field(ge=0, le=100)
    blockers: str | None = None


class ProjectProgressRead(CamelModel):
    id: int
    project_id: int
    author_user_id: int
    author_name: str
    summary: str
    completion_percentage: int
    blockers: str | None
    created_at: datetime


class ProjectDeliverableCreate(CamelModel):
    project_id: int
    title: str = Field(min_length=1, max_length=200)
    description: str | None = None
    submission_url: str = Field(min_length=1, max_length=2048)


class ProjectDeliverableReview(CamelModel):
    status: Literal["Approved", "Changes Requested", "Rejected"]
    feedback: str | None = None


class ProjectDeliverableRead(CamelModel):
    id: int
    project_id: int
    submitted_by_user_id: int
    submitted_by_name: str
    title: str
    description: str | None
    submission_url: str
    status: ProjectDeliverableStatus
    feedback: str | None
    reviewed_by_user_id: int | None
    reviewed_by_name: str | None
    submitted_at: datetime
    reviewed_at: datetime | None


class ProjectWorkspaceRead(CamelModel):
    project: LiveProjectRead
    team: list[ProjectTeamMemberRead]
    tasks: list[ProjectTaskRead]
    progress_updates: list[ProjectProgressRead]
    deliverables: list[ProjectDeliverableRead]
