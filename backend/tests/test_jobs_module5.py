"""Module 5 Job Posting & Discovery tests (rollback-only)."""

import os
import unittest
from datetime import date, timedelta
from uuid import uuid4

import pytest
from fastapi import Response
from sqlalchemy.orm import sessionmaker

os.environ.setdefault("JWT_SECRET_KEY", "test-only-signing-key-not-for-production-123456")
os.environ.setdefault("TPO_REGISTRATION_KEY", "test-only-registration-key-not-for-production-123456")

from backend.api.routes.jobs import (
    announce_job_to_students,
    close_job,
    create_job,
    list_active_jobs,
    publish_job,
    reopen_job,
)
from backend.api.routes.opportunities import (
    apply_to_job,
    list_job_applications,
)
from backend.database import engine
from backend.models import College, Company, Student, User
from backend.schemas import JobApplicationCreate, JobCreate
from backend.security import hash_password


pytestmark = pytest.mark.usefixtures("postgres_schema")


class JobModule5Tests(unittest.TestCase):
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
            college_name=f"M5 College {key}",
            organization_verification_status="Verified",
        )
        self.company = Company(
            company_name=f"M5 Corp {key}",
            website="https://m5.example.com",
            industry="Software",
            recruitment_email=f"hr-{key}@m5.example.com",
            headquarters="Hyderabad",
            country="India",
            status="Verified",
        )
        self.db.add_all([self.college, self.company])
        self.db.flush()

        self.hr_user = User(
            full_name="HR M5",
            email=f"hr-{key}@m5.example.com",
            phone="9000000010",
            password_hash=hash_password("strong-password-123"),
            role="HR",
            company_id=self.company.id,
            account_status="Active",
            is_active=True,
            email_verification_status="Verified",
        )
        self.tpo_user = User(
            full_name="TPO M5",
            email=f"tpo-{key}@m5.edu",
            phone="9000000011",
            password_hash=hash_password("strong-password-123"),
            role="TPO",
            college_id=self.college.id,
            account_status="Active",
            is_active=True,
            email_verification_status="Verified",
        )
        self.student_user = User(
            full_name="Student M5",
            email=f"student-{key}@m5.edu",
            phone="9000000012",
            password_hash=hash_password("strong-password-123"),
            role="Student",
            college_id=self.college.id,
            account_status="Active",
            is_active=True,
            email_verification_status="Verified",
        )
        self.student_profile = Student(
            college_id=self.college.id,
            full_name="Student M5",
            email=f"student-{key}@m5.edu",
            phone="9000000012",
            department="CSE",
            graduation_year="2026",
            cgpa="8.5",
            backlog_count=0,
            skills="Python, React",
            status="Active",
        )
        self.db.add_all(
            [self.hr_user, self.tpo_user, self.student_user, self.student_profile]
        )
        self.db.commit()

    def tearDown(self) -> None:
        self.db.close()
        self.transaction.rollback()
        self.connection.close()

    def test_job_lifecycle_salary_filter_applicants_and_announce(self) -> None:
        deadline = date.today() + timedelta(days=10)
        draft = create_job(
            JobCreate(
                title="Platform Engineer",
                company=self.company.company_name,
                location="Hyderabad",
                job_type="Full-time",
                work_mode="Hybrid",
                salary="900000",
                salary_currency="INR",
                degree="B.Tech",
                required_skills=["Python"],
                required_branches=["CSE"],
                graduation_years=["2026"],
                min_cgpa=7,
                max_backlogs=0,
                deadline=deadline,
                target_college_ids=[self.college.id],
                recruitment_stages=["Coding Test", "Technical Interview"],
                contact_information="hr@m5.example.com",
                description="Build platform services.",
                status="Draft",
            ),
            db=self.db,
            user=self.hr_user,
        )
        self.assertEqual(draft.status, "Draft")
        self.assertEqual(draft.recruiter_id, self.hr_user.id)
        self.assertEqual(draft.degree, "B.Tech")
        self.assertEqual(draft.recruitment_stages, ["Coding Test", "Technical Interview"])

        published = publish_job(draft.id, db=self.db, user=self.hr_user)
        self.assertEqual(published.status, "Active")

        active_kwargs = dict(
            search=None,
            title=None,
            company=None,
            location=None,
            job_type=None,
            eligibility=None,
            skill=None,
            category=None,
            work_mode=None,
            branch=None,
            graduation_year=None,
            experience_level=None,
            recruitment_type=None,
            walk_in=None,
            page=None,
            page_size=None,
            sort_by="createdAt",
            sort_order="desc",
        )
        # Student sees job when minSalary <= 900000, not when minSalary > 900000
        matching = list_active_jobs(
            response=Response(),
            min_salary=500000,
            db=self.db,
            user=self.student_user,
            **active_kwargs,
        )
        self.assertTrue(any(item.id == published.id for item in matching))

        too_high = list_active_jobs(
            response=Response(),
            min_salary=1200000,
            db=self.db,
            user=self.student_user,
            **active_kwargs,
        )
        self.assertFalse(any(item.id == published.id for item in too_high))

        # Student applies; HR views applicants via list_job_applications
        application = apply_to_job(
            JobApplicationCreate(job_id=published.id),
            db=self.db,
            user=self.student_user,
        )
        applicants = list_job_applications(
            job_id=published.id,
            response=Response(),
            search=None,
            status_filter=None,
            branch=None,
            graduation_year=None,
            page=None,
            page_size=None,
            db=self.db,
            user=self.hr_user,
        )
        self.assertEqual([a.id for a in applicants], [application.id])

        # TPO announces job to active students in college
        announced = announce_job_to_students(
            published.id, payload=None, db=self.db, user=self.tpo_user
        )
        self.assertEqual(announced["notifiedCount"], 1)

        closed = close_job(published.id, db=self.db, user=self.hr_user)
        self.assertEqual(closed.status, "Closed")
        reopened = reopen_job(published.id, db=self.db, user=self.hr_user)
        self.assertEqual(reopened.status, "Active")


if __name__ == "__main__":
    unittest.main()
