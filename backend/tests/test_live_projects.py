"""Module 17 Live Industry Projects Management tests (rollback-only)."""

import os
import unittest
from datetime import date, timedelta
from uuid import uuid4

import pytest
from fastapi import HTTPException
from sqlalchemy.orm import sessionmaker

os.environ.setdefault("JWT_SECRET_KEY", "test-only-signing-key-not-for-production-123456")
os.environ.setdefault("TPO_REGISTRATION_KEY", "test-only-registration-key-not-for-production-123456")

from backend.api.routes.live_projects import (
    apply_to_live_project,
    create_live_project,
    create_progress_update,
    create_project_task,
    get_project_workspace,
    list_live_projects,
    publish_live_project,
    review_deliverable,
    select_project_team,
    submit_deliverable,
    update_project_task,
)
from backend.database import engine
from backend.models import College, Company, Student, User
from backend.schemas import (
    LiveProjectCreate,
    ProjectApplicationCreate,
    ProjectDeliverableCreate,
    ProjectDeliverableReview,
    ProjectProgressCreate,
    ProjectTaskCreate,
    ProjectTaskUpdate,
    ProjectTeamSelectionItem,
    ProjectTeamSelectionRequest,
)
from backend.security import hash_password


pytestmark = pytest.mark.usefixtures("postgres_schema")


class LiveProjectsModule17Tests(unittest.TestCase):
    def setUp(self) -> None:
        self.connection = engine.connect()
        self.transaction = self.connection.begin()
        self.session_factory = sessionmaker(
            bind=self.connection,
            autoflush=False,
            join_transaction_mode="create_savepoint",
            expire_on_commit=False,
        )
        self.db = self.session_factory()
        key = uuid4().hex[:8]

        self.college = College(
            college_name=f"M17 College {key}",
            organization_verification_status="Verified",
        )
        self.company = Company(
            company_name=f"M17 Corp {key}",
            website="https://m17.example.com",
            industry="AI",
            recruitment_email=f"hr-{key}@m17.example.com",
            headquarters="Hyderabad",
            country="India",
            status="Verified",
        )
        self.other_company = Company(
            company_name=f"M17 Other {key}",
            website="https://m17-other.example.com",
            industry="Cloud",
            recruitment_email=f"hr-other-{key}@m17.example.com",
            headquarters="Pune",
            country="India",
            status="Verified",
        )
        self.db.add_all([self.college, self.company, self.other_company])
        self.db.flush()

        self.hr_owner = User(
            full_name="HR Owner",
            email=f"hr-{key}@m17.example.com",
            phone="9000000101",
            password_hash=hash_password("strong-password-123"),
            role="HR",
            company_id=self.company.id,
            account_status="Active",
            is_active=True,
            email_verification_status="Verified",
        )
        self.other_hr = User(
            full_name="Other HR",
            email=f"hr-other-{key}@m17.example.com",
            phone="9000000102",
            password_hash=hash_password("strong-password-123"),
            role="HR",
            company_id=self.other_company.id,
            account_status="Active",
            is_active=True,
            email_verification_status="Verified",
        )
        self.student_user = User(
            full_name="Selected Student",
            email=f"student1-{key}@m17.edu",
            phone="9000000103",
            password_hash=hash_password("strong-password-123"),
            role="Student",
            college_id=self.college.id,
            account_status="Active",
            is_active=True,
            email_verification_status="Verified",
        )
        self.outsider_user = User(
            full_name="Outsider Student",
            email=f"student2-{key}@m17.edu",
            phone="9000000104",
            password_hash=hash_password("strong-password-123"),
            role="Student",
            college_id=self.college.id,
            account_status="Active",
            is_active=True,
            email_verification_status="Verified",
        )
        self.student = Student(
            college_id=self.college.id,
            full_name="Selected Student",
            email=f"student1-{key}@m17.edu",
            phone="9000000103",
            department="CSE",
            graduation_year="2026",
            status="Active",
        )
        self.outsider = Student(
            college_id=self.college.id,
            full_name="Outsider Student",
            email=f"student2-{key}@m17.edu",
            phone="9000000104",
            department="ECE",
            graduation_year="2026",
            status="Active",
        )
        self.db.add_all(
            [
                self.hr_owner,
                self.other_hr,
                self.student_user,
                self.outsider_user,
                self.student,
                self.outsider,
            ]
        )
        self.db.commit()

    def tearDown(self) -> None:
        self.db.close()
        self.transaction.rollback()
        self.connection.close()

    def test_live_project_end_to_end_and_permissions(self) -> None:
        # 1. Create and publish project
        draft = create_live_project(
            LiveProjectCreate(
                title="RAG Placement Copilot",
                client_name="Acme FinTech",
                domain="Artificial Intelligence",
                business_description="Build an internal placement assistant.",
                scope="API + React dashboard",
                deliverables_summary="Working prototype and API docs",
                technologies=["React", "FastAPI", "PostgreSQL"],
                duration="8 weeks",
                team_size=2,
                required_roles=["Backend Engineer", "Frontend Engineer"],
                mentor_name="Dr. Rao",
                mentor_email="rao@acme.example.com",
                deadline=date.today() + timedelta(days=14),
                status="Draft",
            ),
            db=self.db,
            user=self.hr_owner,
        )
        self.assertEqual(draft.status, "Draft")

        # Student cannot see Draft projects
        student_visible = list_live_projects(
            search=None, domain=None, status_filter=None, db=self.db, user=self.student_user
        )
        self.assertFalse(any(p.id == draft.id for p in student_visible))

        published = publish_live_project(draft.id, db=self.db, user=self.hr_owner)
        self.assertEqual(published.status, "Published")

        # 2. Student applies
        app = apply_to_live_project(
            published.id,
            ProjectApplicationCreate(
                preferred_role="Backend Engineer",
                statement="Experienced in FastAPI and PostgreSQL.",
            ),
            db=self.db,
            user=self.student_user,
        )
        self.assertEqual(app.status, "Pending")

        # Non-owner cannot select team
        with self.assertRaises(HTTPException) as non_owner_ctx:
            select_project_team(
                published.id,
                ProjectTeamSelectionRequest(
                    members=[ProjectTeamSelectionItem(student_id=self.student.id, role_title="Backend")]
                ),
                db=self.db,
                user=self.other_hr,
            )
        self.assertEqual(non_owner_ctx.exception.status_code, 403)

        # 3. Owner selects team
        team = select_project_team(
            published.id,
            ProjectTeamSelectionRequest(
                members=[
                    ProjectTeamSelectionItem(
                        student_id=self.student.id, role_title="Backend Engineer"
                    )
                ]
            ),
            db=self.db,
            user=self.hr_owner,
        )
        self.assertEqual(len(team), 1)

        # Non-participant student cannot access workspace
        with self.assertRaises(HTTPException) as outsider_ctx:
            get_project_workspace(published.id, db=self.db, user=self.outsider_user)
        self.assertEqual(outsider_ctx.exception.status_code, 403)

        # 4. Owner creates task; participant updates status only
        task = create_project_task(
            ProjectTaskCreate(
                project_id=published.id,
                title="Design schema",
                assigned_to_student_id=self.student.id,
                priority="High",
            ),
            db=self.db,
            user=self.hr_owner,
        )
        with self.assertRaises(HTTPException) as edit_title_ctx:
            update_project_task(
                task.id,
                ProjectTaskUpdate(title="Hijacked title"),
                db=self.db,
                user=self.student_user,
            )
        self.assertEqual(edit_title_ctx.exception.status_code, 403)

        updated_task = update_project_task(
            task.id,
            ProjectTaskUpdate(status="Done"),
            db=self.db,
            user=self.student_user,
        )
        self.assertEqual(updated_task.status, "Done")

        # 5. Participant posts progress update
        progress = create_progress_update(
            ProjectProgressCreate(
                project_id=published.id,
                summary="Schema and core endpoints completed.",
                completion_percentage=100,
            ),
            db=self.db,
            user=self.student_user,
        )
        self.assertEqual(progress.completion_percentage, 100)

        # 6. Participant submits deliverable; owner reviews & approves
        deliverable = submit_deliverable(
            ProjectDeliverableCreate(
                project_id=published.id,
                title="Final Release",
                submission_url="https://github.com/example/rag-copilot",
                description="Ready for evaluation",
            ),
            db=self.db,
            user=self.student_user,
        )
        self.assertEqual(deliverable.status, "Submitted")

        reviewed = review_deliverable(
            deliverable.id,
            ProjectDeliverableReview(status="Approved", feedback="Great execution!"),
            db=self.db,
            user=self.hr_owner,
        )
        self.assertEqual(reviewed.status, "Approved")

        workspace = get_project_workspace(published.id, db=self.db, user=self.student_user)
        self.assertEqual(workspace.project.status, "Completed")
        self.assertEqual(workspace.project.completion_percentage, 100)


if __name__ == "__main__":
    unittest.main()
