from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel


class JobOpportunityRead(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    id: int
    college_id: int | None
    recruiter_id: int | None
    title: str
    company: str
    location: str | None
    job_type: str | None
    salary: str | None
    salary_currency: str | None
    eligibility: str | None
    description: str
    deadline: str | None
    status: Literal["Draft", "Active", "Closed", "Expired"]
    category: str | None
    work_mode: Literal["On-site", "Hybrid", "Remote"] | None
    required_skills: list[str]
    degree: str | None
    required_branches: list[str]
    graduation_years: list[str]
    min_cgpa: float | None
    max_backlogs: int | None
    min_experience_years: float | None
    max_experience_years: float | None
    experience_level: Literal["Any", "Fresher", "Experienced"]
    recruitment_type: Literal["Campus", "Off-campus", "Both"]
    is_walk_in: bool
    application_url: str | None
    recruitment_stages: list[str]
    contact_information: str | None
    target_college_ids: list[int]
    created_at: datetime
