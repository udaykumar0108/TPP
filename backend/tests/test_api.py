"""Module 2/20 API tests using PostgreSQL and rollback-only transactions."""

import unittest
import os
import tempfile
from datetime import datetime, time, timedelta, timezone
from urllib.parse import parse_qs, urlparse
from uuid import uuid4
from unittest.mock import patch

import jwt
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.orm import sessionmaker

TEST_DATABASE_URL = os.getenv("TPP_TEST_DATABASE_URL")
if not TEST_DATABASE_URL:
    raise RuntimeError(
        "Set TPP_TEST_DATABASE_URL to a dedicated PostgreSQL test database; "
        "refusing to run integration tests against the configured application database."
    )
os.environ["DATABASE_URL"] = TEST_DATABASE_URL
os.environ.setdefault("JWT_SECRET_KEY", "test-only-signing-key-not-for-production-123456")
os.environ.setdefault("TPO_REGISTRATION_KEY", "test-only-registration-key-not-for-production-123456")

from backend.api.dependencies import get_db
from backend.auth_services import clear_rate_limits_for_tests
from backend.database import engine
from backend.api.application import app
from backend.models import (
    College,
    Company,
    Event,
    Interview,
    Job,
    JobApplication,
    PlatformSetting,
    Student,
    User,
)
from backend.security import create_access_token, hash_password


pytestmark = pytest.mark.usefixtures("postgres_schema")


class APIBehaviorTests(unittest.TestCase):
    def setUp(self) -> None:
        clear_rate_limits_for_tests()
        if engine.dialect.name != "postgresql":
            self.fail("Backend integration tests require the configured PostgreSQL DB.")

        self.connection = engine.connect()
        self.transaction = self.connection.begin()
        self.session_factory = sessionmaker(
            bind=self.connection,
            autoflush=False,
            join_transaction_mode="create_savepoint",
            expire_on_commit=False,
        )

        def override_get_db():
            db = self.session_factory()
            try:
                yield db
            finally:
                db.close()

        app.dependency_overrides[get_db] = override_get_db
        self.client = TestClient(app)
        self.test_key = uuid4().hex
        self.college = College(college_name=f"Test College {self.test_key}")
        db = self.session_factory()
        db.add(self.college)
        db.flush()
        self.tpo = User(
            full_name="Test TPO",
            email=f"actor-{self.test_key}@example.edu",
            phone="+1 415 555 0100",
            password_hash=hash_password("test-password"),
            role="TPO",
            college_id=self.college.id,
        )
        db.add(self.tpo)
        db.commit()
        db.close()
        self.client.headers["Authorization"] = f"Bearer {create_access_token(self.tpo.id)}"

    def tearDown(self) -> None:
        self.client.close()
        app.dependency_overrides.clear()
        if not self.transaction.is_active:
            self.connection.close()
            engine.dispose()
            self.fail("A test request committed outside its rollback-only transaction.")
        self.transaction.rollback()
        self.connection.close()
        with engine.connect() as verification_connection:
            college_count = verification_connection.execute(
                text("SELECT count(*) FROM colleges WHERE college_name LIKE :pattern"),
                {"pattern": f"%{self.test_key}%"},
            ).scalar_one()
            job_count = verification_connection.execute(
                text("SELECT count(*) FROM jobs WHERE title LIKE :pattern"),
                {"pattern": f"%{self.test_key}%"},
            ).scalar_one()
            student_count = verification_connection.execute(
                text("SELECT count(*) FROM students WHERE email LIKE :pattern"),
                {"pattern": f"%{self.test_key}%"},
            ).scalar_one()
            team_count = verification_connection.execute(
                text("SELECT count(*) FROM placement_team_members WHERE email LIKE :pattern"),
                {"pattern": f"%{self.test_key}%"},
            ).scalar_one()
            saved_count = verification_connection.execute(
                text(
                    "SELECT count(*) FROM saved_opportunities saved "
                    "JOIN students student ON student.id = saved.student_id "
                    "WHERE student.email LIKE :pattern"
                ),
                {"pattern": f"%{self.test_key}%"},
            ).scalar_one()
            application_count = verification_connection.execute(
                text(
                    "SELECT count(*) FROM job_applications application "
                    "JOIN students student ON student.id = application.student_id "
                    "WHERE student.email LIKE :pattern"
                ),
                {"pattern": f"%{self.test_key}%"},
            ).scalar_one()
            user_count = verification_connection.execute(
                text("SELECT count(*) FROM users WHERE email LIKE :pattern"),
                {"pattern": f"%{self.test_key}%"},
            ).scalar_one()
        self.assertEqual(college_count, 0, "Test college row was not rolled back.")
        self.assertEqual(job_count, 0, "Test job rows were not rolled back.")
        self.assertEqual(student_count, 0, "Test student rows were not rolled back.")
        self.assertEqual(team_count, 0, "Test team rows were not rolled back.")
        self.assertEqual(saved_count, 0, "Test saved-opportunity rows were not rolled back.")
        self.assertEqual(application_count, 0, "Test application rows were not rolled back.")
        self.assertEqual(user_count, 0, "Test user rows were not rolled back.")
        engine.dispose()

    def create_user(
        self, role: str, email: str, college_id: int | None = None
    ) -> User:
        db = self.session_factory()
        user = User(
            full_name=f"Test {role}",
            email=email,
            phone="+1 415 555 0101",
            password_hash=hash_password("test-password"),
            role=role,
            college_id=college_id,
        )
        db.add(user)
        db.commit()
        db.close()
        return user

    def authenticate(self, user: User) -> None:
        self.client.headers["Authorization"] = f"Bearer {create_access_token(user.id)}"

    def test_hr_recruitment_activity_is_company_scoped_and_includes_interview(self) -> None:
        db = self.session_factory()
        company = Company(
            company_name=f"HR Activity {self.test_key}",
            website="https://activity.example.com",
            industry="Technology",
            recruitment_email=f"recruiting-{self.test_key}@example.com",
            headquarters="Test City",
            country="Test Country",
            status="Verified",
        )
        other_company = Company(
            company_name=f"Other HR Activity {self.test_key}",
            website="https://other.example.com",
            industry="Technology",
            recruitment_email=f"other-{self.test_key}@example.com",
            headquarters="Other City",
            country="Test Country",
            status="Verified",
        )
        db.add_all([company, other_company])
        db.flush()
        hr = User(
            full_name="Test HR",
            email=f"hr-activity-{self.test_key}@example.com",
            phone="+1 415 555 0102",
            password_hash=hash_password("test-password"),
            role="HR",
            company_id=company.id,
        )
        student = Student(
            full_name="Interview Candidate",
            email=f"candidate-{self.test_key}@example.edu",
            phone="+1 415 555 0103",
            department="Computer Science",
            graduation_year="2028",
            status="Active",
            college_id=self.college.id,
        )
        company_job = Job(
            title=f"HR Activity Job {self.test_key}",
            company=company.company_name,
            description="Test interview activity",
            status="Active",
        )
        college_job = Job(
            title=f"College HR Activity Job {self.test_key}",
            company=company.company_name,
            description="College-owned job must not be visible to HR",
            status="Active",
            college_id=self.college.id,
        )
        other_job = Job(
            title=f"Other HR Activity Job {self.test_key}",
            company=other_company.company_name,
            description="Company-scoped interview test",
            status="Active",
        )
        db.add_all([hr, student, company_job, college_job, other_job])
        db.flush()
        application = JobApplication(
            student_id=student.id,
            job_id=company_job.id,
            status="Interview",
        )
        other_application = JobApplication(
            student_id=student.id,
            job_id=other_job.id,
            status="Interview",
        )
        college_application = JobApplication(
            student_id=student.id,
            job_id=college_job.id,
            status="Interview",
        )
        db.add_all([application, other_application, college_application])
        db.flush()
        starts_at = datetime.now(timezone.utc) + timedelta(days=1)
        interview = Interview(
            application_id=application.id,
            round_name="Technical Round",
            starts_at=starts_at,
            ends_at=starts_at + timedelta(minutes=45),
            mode="Online",
            meeting_details="https://meet.example.com/interview",
            interviewer="Test Interviewer",
            notes="Bring a portfolio",
            status="SCHEDULED",
        )
        other_interview = Interview(
            application_id=other_application.id,
            round_name="Other Company Round",
            starts_at=starts_at,
            mode="Phone",
            status="SCHEDULED",
        )
        college_interview = Interview(
            application_id=college_application.id,
            round_name="College-owned Round",
            starts_at=starts_at,
            mode="Phone",
            status="SCHEDULED",
        )
        db.add_all([interview, other_interview, college_interview])
        db.commit()
        application_id = application.id
        other_application_id = other_application.id
        college_application_id = college_application.id
        interview_id = interview.id
        other_interview_id = other_interview.id
        college_interview_id = college_interview.id
        db.close()

        self.authenticate(hr)
        activity = self.client.get("/api/interviews")
        self.assertEqual(activity.status_code, 200, activity.text)
        self.assertEqual([item["id"] for item in activity.json()], [interview_id])
        self.assertNotIn(other_interview_id, [item["id"] for item in activity.json()])
        self.assertNotIn(college_interview_id, [item["id"] for item in activity.json()])

        application_list = self.client.get("/api/hr/applications")
        self.assertEqual(application_list.status_code, 200, application_list.text)
        self.assertEqual([item["id"] for item in application_list.json()], [application_id])
        application_detail = self.client.get(f"/api/hr/applications/{application_id}")
        self.assertEqual(application_detail.status_code, 200, application_detail.text)
        interview_detail = application_detail.json()["interview"]
        self.assertEqual(interview_detail["id"], interview_id)
        self.assertEqual(interview_detail["roundName"], "Technical Round")
        self.assertEqual(interview_detail["status"], "SCHEDULED")
        self.assertEqual(
            self.client.get(f"/api/hr/applications/{other_application_id}").status_code,
            404,
        )
        self.assertEqual(
            self.client.get(f"/api/hr/applications/{college_application_id}").status_code,
            404,
        )
        self.assertEqual(
            self.client.get(f"/api/applications/{college_application_id}").status_code,
            404,
        )

    def test_college_registration_search_contact_update_and_delete(self) -> None:
        unassigned_tpo = self.create_user(
            "TPO", f"new-tpo-{self.test_key}@example.edu"
        )
        self.authenticate(unassigned_tpo)
        college_data = {
            "collegeName": f"TPP Integration {self.test_key}",
            "website": "https://example.edu",
            "collegeType": "Engineering",
            "university": "Example University",
            "address": "1 College Road",
            "city": "Example City",
            "state": "Example State",
            "departments": "CSE, ECE",
            "graduationYears": "2027, 2028",
            "placementContact": "Placement Officer",
            "placementEmail": f"tpo-{self.test_key}@example.edu",
            "placementPhone": "+1 (415) 555-0132",
        }
        created = self.client.post("/api/colleges", json=college_data)
        self.assertEqual(created.status_code, 201, created.text)
        college_id = created.json()["id"]
        self.assertEqual(created.json()["collegeName"], college_data["collegeName"])

        filtered = self.client.get(
            "/api/colleges",
            params={
                "search": self.test_key,
                "city": "example city",
                "state": "EXAMPLE STATE",
                "collegeType": "engineering",
            },
        )
        self.assertEqual(filtered.status_code, 200)
        self.assertEqual([item["id"] for item in filtered.json()], [college_id])
        self.assertEqual(
            self.client.get("/api/colleges").status_code,
            200,
        )
        self.assertEqual(
            self.client.get(f"/api/colleges/{college_id}").status_code, 200
        )

        contact = self.client.get(
            f"/api/colleges/{college_id}/placement-contact"
        )
        self.assertEqual(contact.status_code, 200)
        self.assertEqual(contact.json()["placementContact"], "Placement Officer")
        updated_contact = self.client.patch(
            f"/api/colleges/{college_id}/placement-contact",
            json={"placementEmail": f"new-{self.test_key}@example.edu"},
        )
        self.assertEqual(updated_contact.status_code, 200)
        self.assertEqual(
            updated_contact.json()["placementEmail"],
            f"new-{self.test_key}@example.edu",
        )
        self.assertEqual(
            updated_contact.json()["placementPhone"],
            college_data["placementPhone"],
        )

        college_data["collegeName"] += " Updated"
        updated = self.client.put(
            f"/api/colleges/{college_id}", json=college_data
        )
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.json()["collegeName"], college_data["collegeName"])
        self.assertEqual(
            self.client.delete(f"/api/colleges/{college_id}").status_code, 409
        )
        self.assertEqual(self.client.get(f"/api/colleges/{college_id}").status_code, 200)

    def test_college_validation_and_missing_id_errors(self) -> None:
        valid_college = {
            "collegeName": f"Valid College {self.test_key}",
            "collegeType": "Engineering",
            "address": "Address",
            "city": "City",
            "state": "State",
            "university": "Example University",
            "departments": "Computer Science",
            "graduationYears": "2027, 2028",
            "placementContact": "Placement Officer",
            "placementEmail": f"valid-{self.test_key}@example.edu",
            "placementPhone": "+1 (415) 555-0191",
        }
        for invalid_fields in (
            {"collegeName": "   "},
            {"placementEmail": "not-an-email"},
            {"placementPhone": "555"},
        ):
            payload = {**valid_college, **invalid_fields}
            response = self.client.post("/api/colleges", json=payload)
            self.assertEqual(response.status_code, 422, response.text)
        self.assertEqual(self.client.get("/api/colleges/2147483647").status_code, 404)

    def test_job_crud_search_filters_and_active_opportunities(self) -> None:
        prefix = f"TPP-{self.test_key}"

        def create_job(title: str, deadline: str, status: str = "Active") -> dict:
            response = self.client.post(
                "/api/jobs",
                json={
                    "title": f"{prefix} {title}",
                    "company": f"Company {self.test_key}",
                    "location": "Remote",
                    "jobType": "Internship",
                    "workMode": "Remote",
                    "requiredSkills": ["Python"],
                    "salary": "15,000/month",
                    "eligibility": "Computer Science",
                    "description": "Integration test position",
                    "deadline": deadline,
                    "status": status,
                },
            )
            self.assertEqual(response.status_code, 201, response.text)
            return response.json()

        active = create_job("Active", "2099-12-31")
        expired = create_job("Expired", "2000-01-01")
        closed = create_job("Closed", "2099-12-31", "Closed")

        self.assertEqual(active["status"], "Active")
        self.assertEqual(expired["status"], "Expired")
        self.assertEqual(closed["status"], "Closed")

        opportunities = self.client.get(
            "/api/jobs/active",
            params={
                "title": "Active",
                "company": f"Company {self.test_key}",
                "location": "Remote",
                "jobType": "Internship",
                "eligibility": "Computer Science",
                "skill": "Python",
            },
        )
        self.assertEqual(opportunities.status_code, 200)
        self.assertEqual([item["id"] for item in opportunities.json()], [active["id"]])
        self.assertEqual(
            self.client.get(
                "/api/jobs/active",
                params={"search": prefix, "skill": "Java"},
            ).json(),
            [],
        )

        expired_filter = self.client.get(
            "/api/jobs",
            params={"search": prefix, "status": "Expired"},
        )
        self.assertEqual([item["id"] for item in expired_filter.json()], [expired["id"]])
        closed_filter = self.client.get(
            "/api/jobs",
            params={"search": prefix, "status": "Closed"},
        )
        self.assertEqual([item["id"] for item in closed_filter.json()], [closed["id"]])
        self.assertEqual(
            self.client.get("/api/jobs", params={"search": prefix}).status_code,
            200,
        )
        self.assertEqual(
            self.client.get(f"/api/jobs/{active['id']}").status_code, 200
        )

        replacement = {
            "title": f"{prefix} Revised",
            "company": f"Company {self.test_key}",
            "location": "Hybrid",
            "jobType": "Full-time",
            "workMode": "Hybrid",
            "salary": "6 LPA",
            "eligibility": "CSE",
            "description": "Updated position description",
            "deadline": "2099-12-31",
            "status": "Active",
        }
        updated = self.client.put(
            f"/api/jobs/{active['id']}", json=replacement
        )
        self.assertEqual(updated.status_code, 200, updated.text)
        self.assertEqual(updated.json()["location"], "Hybrid")
        self.assertEqual(
            self.client.delete(f"/api/jobs/{active['id']}").status_code, 204
        )
        self.assertEqual(
            self.client.get(f"/api/jobs/{active['id']}").status_code, 404
        )

    def test_job_validation_and_invalid_ids(self) -> None:
        invalid_job = {
            "title": f"Valid job {self.test_key}",
            "company": "Company",
            "location": "Remote",
            "jobType": "Internship",
            "workMode": "Remote",
            "salary": "6 LPA",
            "eligibility": "CSE",
            "description": "Description",
            "deadline": "2099-12-31",
            "status": "Active",
        }
        for invalid_fields in (
            {"title": "   "},
            {"jobType": "Invalid Type"},
            {"workMode": "Teleport"},
            {"deadline": "not-a-date"},
        ):
            payload = {**invalid_job, **invalid_fields}
            response = self.client.post("/api/jobs", json=payload)
            self.assertEqual(response.status_code, 422, response.text)
        self.assertEqual(self.client.get("/api/jobs/2147483647").status_code, 404)
        self.assertEqual(
            self.client.get("/api/jobs", params={"status": "Unknown"}).status_code,
            422,
        )

    def test_job_draft_publish_and_status_transitions(self) -> None:
        draft = self.client.post(
            "/api/jobs",
            json={
                "title": f"Draft job {self.test_key}",
                "company": "Draft Company",
                "description": "Initially unpublished",
            },
        )
        self.assertEqual(draft.status_code, 201, draft.text)
        job_id = draft.json()["id"]
        self.assertEqual(draft.json()["status"], "Draft")
        self.assertEqual(
            self.client.post(f"/api/jobs/{job_id}/publish").status_code, 422
        )

        updated = self.client.patch(
            f"/api/jobs/{job_id}",
            json={
                "location": "Remote",
                "jobType": "Full-time",
                "workMode": "Remote",
                "deadline": "2099-12-31",
            },
        )
        self.assertEqual(updated.status_code, 200, updated.text)
        published = self.client.post(f"/api/jobs/{job_id}/publish")
        self.assertEqual(published.status_code, 200, published.text)
        self.assertEqual(published.json()["status"], "Active")
        closed = self.client.post(f"/api/jobs/{job_id}/close")
        self.assertEqual(closed.status_code, 200, closed.text)
        self.assertEqual(closed.json()["status"], "Closed")
        reopened = self.client.post(f"/api/jobs/{job_id}/reopen")
        self.assertEqual(reopened.status_code, 200, reopened.text)
        self.assertEqual(reopened.json()["status"], "Active")

    def test_college_uploads_are_private_and_content_validated(self) -> None:
        with tempfile.TemporaryDirectory() as storage_directory:
            previous_directory = os.environ.get("TPP_PRIVATE_STORAGE_DIR")
            os.environ["TPP_PRIVATE_STORAGE_DIR"] = storage_directory
            try:
                png = b"\x89PNG\r\n\x1a\n" + b"test-image"
                uploaded = self.client.put(
                    "/api/colleges/me/logo",
                    files={"file": ("college.png", png, "image/png")},
                )
                self.assertEqual(uploaded.status_code, 200, uploaded.text)
                self.assertEqual(uploaded.json()["logoFileName"], "college.png")
                self.assertNotIn("storageKey", uploaded.text)
                self.assertEqual(
                    self.client.get("/api/colleges/me/logo").content, png
                )
                invalid = self.client.put(
                    "/api/colleges/me/logo",
                    files={"file": ("fake.png", b"not-a-png", "image/png")},
                )
                self.assertEqual(invalid.status_code, 422, invalid.text)

                authorization = self.client.headers["Authorization"]
                del self.client.headers["Authorization"]
                self.assertEqual(self.client.get("/api/colleges/me/logo").status_code, 401)
                self.client.headers["Authorization"] = authorization

                db = self.session_factory()
                other_college = College(college_name=f"Upload Scope {self.test_key}")
                db.add(other_college)
                db.flush()
                other_tpo = User(
                    full_name="Other TPO",
                    email=f"upload-scope-{self.test_key}@example.edu",
                    phone="+1 415 555 0150",
                    password_hash=hash_password("test-password"),
                    role="TPO",
                    college_id=other_college.id,
                )
                db.add(other_tpo)
                db.commit()
                db.close()
                self.authenticate(other_tpo)
                self.assertEqual(self.client.get("/api/colleges/me/logo").status_code, 404)
            finally:
                if previous_directory is None:
                    os.environ.pop("TPP_PRIVATE_STORAGE_DIR", None)
                else:
                    os.environ["TPP_PRIVATE_STORAGE_DIR"] = previous_directory

    def test_auth_registration_login_and_password_response(self) -> None:
        email = f"tpo-{self.test_key}@example.edu"
        registered = self.client.post(
            "/api/auth/register",
            json={
                "fullName": "Test TPO",
                "email": email,
                "phone": "+1 (415) 555-0199",
                "password": "strong-password",
                "role": "TPO",
                "registrationKey": os.environ["TPO_REGISTRATION_KEY"],
                "college": {
                    "collegeName": f"Registered College {self.test_key}",
                    "collegeType": "Engineering",
                    "address": "Address",
                    "city": "City",
                    "state": "State",
                    "university": "Example University",
                    "departments": "Computer Science",
                    "graduationYears": "2027, 2028",
                    "placementContact": "Placement Officer",
                    "placementEmail": f"placement-{self.test_key}@example.edu",
                    "placementPhone": "+1 (415) 555-0191",
                },
                "designation": "Training and Placement Officer",
            },
        )
        self.assertEqual(registered.status_code, 201, registered.text)
        self.assertNotIn("password", registered.json())
        self.assertNotIn("passwordHash", registered.json())

        login = self.client.post(
            "/api/auth/login",
            json={"email": email, "password": "strong-password"},
        )
        self.assertEqual(login.status_code, 200, login.text)
        self.assertEqual(login.json()["user"]["email"], email)
        self.assertTrue(login.json()["accessToken"])
        self.assertEqual(login.json()["tokenType"], "bearer")
        self.assertNotIn("passwordHash", login.json()["user"])
        authenticated = self.client.get(
            "/api/auth/me",
            headers={"Authorization": f"Bearer {login.json()['accessToken']}"},
        )
        self.assertEqual(authenticated.status_code, 200)
        self.assertEqual(authenticated.json()["email"], email)

        oauth_token = self.client.post(
            "/api/auth/token",
            data={"username": email, "password": "strong-password"},
        )
        self.assertEqual(oauth_token.status_code, 200, oauth_token.text)
        self.assertEqual(oauth_token.json()["tokenType"], "bearer")

        bad_login = self.client.post(
            "/api/auth/login",
            json={"email": email, "password": "wrong-password"},
        )
        self.assertEqual(bad_login.status_code, 401)
        self.assertEqual(
            self.client.post(
                "/api/auth/register",
                json={
                    "fullName": "Untrusted HR",
                    "email": f"hr-public-{self.test_key}@example.edu",
                    "phone": "+1 (415) 555-0198",
                    "password": "strong-password",
                    "role": "HR",
                },
            ).status_code,
            422,
        )

    def test_student_and_team_crud(self) -> None:
        student_email = f"student-{self.test_key}@example.edu"
        student = self.client.post(
            "/api/students",
            json={
                "name": "Test Student",
                "email": student_email,
                "department": "Computer Science",
                "year": "2027",
                "phone": "+1 (415) 555-0177",
                "status": "Active",
            },
        )
        self.assertEqual(student.status_code, 201, student.text)
        student_id = student.json()["id"]
        self.assertEqual(self.client.get("/api/students").status_code, 200)
        self.assertEqual(self.client.get(f"/api/students/{student_id}").status_code, 200)

        profile = self.client.put(
            f"/api/students/{student_id}/profile",
            json={
                "fullName": "Test Student",
                "email": student_email,
                "phone": "+1 (415) 555-0177",
                "department": "Computer Science",
                "graduationYear": "2027",
            },
        )
        self.assertEqual(profile.status_code, 200, profile.text)
        self.assertEqual(
            self.client.delete(f"/api/students/{student_id}").status_code,
            204,
        )

        team_email = f"team-{self.test_key}@example.edu"
        member = self.client.post(
            "/api/placement-team",
            json={
                "name": "Test Placement Officer",
                "email": team_email,
                "phone": "+1 (415) 555-0188",
                "role": "Placement Officer",
            },
        )
        self.assertEqual(member.status_code, 201, member.text)
        member_id = member.json()["id"]
        self.assertEqual(self.client.get("/api/placement-team").status_code, 200)
        self.assertEqual(
            self.client.delete(f"/api/placement-team/{member_id}").status_code,
            204,
        )

    def test_missing_invalid_and_expired_tokens_are_rejected(self) -> None:
        authorization = self.client.headers["Authorization"]
        del self.client.headers["Authorization"]
        self.assertEqual(self.client.get("/api/jobs").status_code, 401)
        self.assertEqual(
            self.client.post(
                "/api/jobs",
                json={
                    "title": "Unauthenticated",
                    "company": "Example",
                    "location": "Remote",
                    "jobType": "Internship",
                    "salary": "Unpaid",
                    "eligibility": "All",
                    "description": "Should not be created",
                    "deadline": "2099-12-31",
                },
            ).status_code,
            401,
        )
        self.client.headers["Authorization"] = "Bearer not-a-jwt"
        self.assertEqual(self.client.get("/api/jobs").status_code, 401)

        expired = jwt.encode(
            {
                "sub": str(self.tpo.id),
                "iss": "tpp-api",
                "iat": datetime.now(timezone.utc) - timedelta(minutes=2),
                "exp": datetime.now(timezone.utc) - timedelta(minutes=1),
            },
            os.environ["JWT_SECRET_KEY"],
            algorithm="HS256",
        )
        self.client.headers["Authorization"] = f"Bearer {expired}"
        self.assertEqual(self.client.get("/api/jobs").status_code, 401)
        self.client.headers["Authorization"] = authorization

    def test_student_registration_access_and_private_profile(self) -> None:
        student_email = f"student-account-{self.test_key}@example.edu"
        roster = self.client.post(
            "/api/students",
            json={
                "name": "Roster Student",
                "email": student_email,
                "department": "Computer Science",
                "year": "2027",
                "phone": "+1 (415) 555-0111",
                "status": "Active",
            },
        )
        self.assertEqual(roster.status_code, 201, roster.text)
        student_id = roster.json()["id"]

        invalid_registration = self.client.post(
            "/api/auth/register",
            json={
                "fullName": "Roster Student",
                "email": student_email,
                "phone": "+1 (415) 555-0199",
                "password": "student-password",
                "role": "Student",
            },
        )
        self.assertEqual(invalid_registration.status_code, 403)

        registration = self.client.post(
            "/api/auth/register",
            json={
                "fullName": "Roster Student",
                "email": student_email,
                "phone": "+1 (415) 555-0111",
                "password": "student-password",
                "role": "Student",
            },
        )
        self.assertEqual(registration.status_code, 201, registration.text)
        token = self.client.post(
            "/api/auth/login",
            json={"email": student_email, "password": "student-password"},
        ).json()["accessToken"]
        student_headers = {"Authorization": f"Bearer {token}"}

        self.assertEqual(
            self.client.get(f"/api/students/{student_id}", headers=student_headers).status_code,
            200,
        )
        self.assertEqual(
            self.client.get("/api/students", headers=student_headers).status_code,
            403,
        )
        self.assertEqual(
            self.client.post(
                "/api/jobs",
                headers=student_headers,
                json={
                    "title": "Forbidden",
                    "company": "Example",
                    "location": "Remote",
                    "jobType": "Internship",
                    "salary": "Unpaid",
                    "eligibility": "All",
                    "description": "Should not be created",
                    "deadline": "2099-12-31",
                },
            ).status_code,
            403,
        )
        profile = self.client.get("/api/students/me/profile", headers=student_headers)
        self.assertEqual(profile.status_code, 200, profile.text)
        self.assertEqual(profile.json()["email"], student_email)
        changed_email = self.client.put(
            "/api/students/me/profile",
            headers=student_headers,
            json={
                "fullName": "Roster Student",
                "email": f"someone-else-{self.test_key}@example.edu",
                "phone": "+1 (415) 555-0111",
                "department": "Computer Science",
                "graduationYear": "2027",
            },
        )
        self.assertEqual(changed_email.status_code, 403)

        published_event = self.client.post(
            "/api/events",
            json={
                "title": f"Published event {self.test_key}",
                "description": "Student-visible event",
                "date": "2099-12-31",
                "time": "10:00",
                "venue": "Campus",
                "type": "Workshop",
                "status": "Published",
            },
        )
        self.assertEqual(published_event.status_code, 201, published_event.text)
        draft_event = self.client.post(
            "/api/events",
            json={
                "title": f"Draft event {self.test_key}",
                "description": "Not student-visible",
                "date": "2099-12-31",
                "time": "11:00",
                "venue": "Campus",
                "type": "Workshop",
                "status": "Draft",
            },
        )
        self.assertEqual(draft_event.status_code, 201, draft_event.text)
        student_events = self.client.get("/api/events", headers=student_headers)
        self.assertEqual(student_events.status_code, 200)
        self.assertEqual(
            [event["id"] for event in student_events.json()],
            [published_event.json()["id"]],
        )
        db = self.session_factory()
        other_college = College(college_name=f"Event College {self.test_key}")
        db.add(other_college)
        db.flush()
        other_event = Event(
            title=f"Other college event {self.test_key}",
            description="Not visible to this student",
            date=datetime(2099, 12, 31).date(),
            time=time(12, 0),
            venue="Other campus",
            event_type="Workshop",
            status="Published",
            college_id=other_college.id,
        )
        db.add(other_event)
        db.commit()
        other_event_id = other_event.id
        db.close()
        self.assertEqual(
            self.client.get(
                f"/api/events/{other_event_id}", headers=student_headers
            ).status_code,
            404,
        )
        self.assertEqual(
            self.client.delete(
                f"/api/events/{published_event.json()['id']}",
                headers=student_headers,
            ).status_code,
            403,
        )
        other_student = self.client.post(
            "/api/students",
            json={
                "name": "Another Student",
                "email": f"another-{self.test_key}@example.edu",
                "department": "Engineering",
                "year": "2028",
                "phone": "+1 (415) 555-0112",
            },
        ).json()
        self.assertEqual(
            self.client.get(
                f"/api/students/{other_student['id']}", headers=student_headers
            ).status_code,
            403,
        )
        self.assertEqual(
            self.client.put(
                f"/api/students/{student_id}",
                json={
                    "name": "Roster Student",
                    "email": student_email,
                    "department": "Computer Science",
                    "year": "2027",
                    "phone": "+1 (415) 555-0111",
                    "status": "Inactive",
                },
            ).status_code,
            200,
        )
        self.assertEqual(
            self.client.get("/api/auth/me", headers=student_headers).status_code,
            401,
        )

    def test_college_scoped_permissions_and_hr_job_role(self) -> None:
        db = self.session_factory()
        other_college = College(college_name=f"Other College {self.test_key}")
        db.add(other_college)
        db.flush()
        other_student = Student(
            full_name="Other College Student",
            email=f"other-student-{self.test_key}@example.edu",
            phone="4155550222",
            department="Engineering",
            graduation_year="2028",
            status="Active",
            college_id=other_college.id,
        )
        db.add(other_student)
        db.commit()
        other_student_id = other_student.id
        other_college_id = other_college.id
        db.close()
        self.assertEqual(
            self.client.get(f"/api/students/{other_student_id}").status_code,
            403,
        )

        own_job = self.client.post(
            "/api/jobs",
            json={
                "title": f"Owned job {self.test_key}",
                "company": "Company",
                "location": "Remote",
                "jobType": "Full-time",
                "salary": "6 LPA",
                "eligibility": "CSE",
                "description": "Owned by this college",
                "deadline": "2099-12-31",
            },
        )
        self.assertEqual(own_job.status_code, 201, own_job.text)
        self.assertEqual(own_job.json()["collegeId"], self.college.id)

        other_tpo = self.create_user(
            "TPO", f"other-tpo-{self.test_key}@example.edu", other_college_id
        )
        self.authenticate(other_tpo)
        self.assertEqual(
            self.client.delete(f"/api/jobs/{own_job.json()['id']}").status_code,
            403,
        )
        self.assertEqual(self.client.get("/api/colleges").status_code, 200)
        self.assertEqual(
            self.client.get(f"/api/colleges/{self.college.id}").status_code, 403
        )

        hr = self.create_user("HR", f"hr-{self.test_key}@example.edu")
        self.authenticate(hr)
        self.assertEqual(self.client.get("/api/colleges").status_code, 403)
        self.assertEqual(
            self.client.get(f"/api/jobs/{own_job.json()['id']}").status_code, 404
        )
        self.assertEqual(
            self.client.put(
                f"/api/jobs/{own_job.json()['id']}",
                json={
                    "title": f"Unauthorized revision {self.test_key}",
                    "company": "Company",
                    "location": "Remote",
                    "jobType": "Full-time",
                    "salary": "9 LPA",
                    "eligibility": "All",
                    "description": "Should not update",
                    "deadline": "2099-12-31",
                },
            ).status_code,
            403,
        )
        self.assertEqual(
            self.client.delete(f"/api/jobs/{own_job.json()['id']}").status_code,
            403,
        )
        hr_jobs = self.client.get("/api/jobs").json()
        self.assertEqual([job["id"] for job in hr_jobs], [])

        hr_job = self.client.post(
            "/api/jobs",
            json={
                "title": f"HR job {self.test_key}",
                "company": "Global Company",
                "location": "Remote",
                "jobType": "Full-time",
                "salary": "8 LPA",
                "eligibility": "All branches",
                "description": "Global HR-managed position",
                "deadline": "2099-12-31",
            },
        )
        self.assertEqual(hr_job.status_code, 201, hr_job.text)
        self.assertIsNone(hr_job.json()["collegeId"])
        self.assertEqual(
            [
                job["id"]
                for job in self.client.get(
                    "/api/jobs", params={"search": f"HR job {self.test_key}"}
                ).json()
            ],
            [hr_job.json()["id"]],
        )
        updated_hr_job = self.client.put(
            f"/api/jobs/{hr_job.json()['id']}",
            json={
                "title": f"Updated HR job {self.test_key}",
                "company": "Global Company",
                "location": "Hybrid",
                "jobType": "Full-time",
                "salary": "9 LPA",
                "eligibility": "All branches",
                "description": "Updated global position",
                "deadline": "2099-12-31",
            },
        )
        self.assertEqual(updated_hr_job.status_code, 200, updated_hr_job.text)
        self.assertEqual(updated_hr_job.json()["location"], "Hybrid")
        self.assertEqual(
            self.client.delete(f"/api/jobs/{hr_job.json()['id']}").status_code,
            204,
        )

    def test_college_duplicate_policy_and_identity_reverification(self) -> None:
        unassigned_tpo = self.create_user(
            "TPO", f"register-{self.test_key}@example.edu"
        )
        self.authenticate(unassigned_tpo)
        college_data = {
            "collegeName": f"Duplicate Check {self.test_key}",
            "collegeType": "Engineering",
            "address": "1 College Road",
            "city": "Example City",
            "state": "Example State",
            "university": "Example University",
            "departments": "Computer Science",
            "graduationYears": "2027, 2028",
            "placementContact": "Placement Officer",
            "placementEmail": f"placement-{self.test_key}@example.edu",
            "placementPhone": "+1 (415) 555-0191",
            "collegeCode": f"CODE-{self.test_key}",
            "institutionEmail": f"office-{self.test_key}@example.edu",
        }
        created = self.client.post("/api/colleges", json=college_data)
        self.assertEqual(created.status_code, 201, created.text)
        college_id = created.json()["id"]
        self.assertEqual(created.json()["organizationVerificationStatus"], "Pending")
        self.assertTrue(created.json()["identityReviewRequired"])
        self.assertEqual(
            self.client.get("/api/colleges/me").json()["id"],
            college_id,
        )

        duplicate = {
            **college_data,
            "collegeName": f"  Duplicate   Check {self.test_key} ",
            "city": " example city ",
            "state": "EXAMPLE STATE",
            "collegeCode": None,
            "institutionEmail": None,
        }
        rejected = self.client.post("/api/colleges", json=duplicate)
        self.assertEqual(rejected.status_code, 409, rejected.text)
        duplicate_code = {
            **college_data,
            "collegeName": f"Different College {self.test_key}",
            "city": "Different City",
            "collegeCode": f" code-{self.test_key} ",
            "institutionEmail": None,
        }
        self.assertEqual(
            self.client.post("/api/colleges", json=duplicate_code).status_code,
            409,
        )
        duplicate_email = {
            **college_data,
            "collegeName": f"Email Collision {self.test_key}",
            "city": "Different City",
            "collegeCode": None,
        }
        self.assertEqual(
            self.client.post("/api/colleges", json=duplicate_email).status_code,
            409,
        )

        db = self.session_factory()
        college = db.query(College).filter(College.id == college_id).one()
        college.organization_verification_status = "Verified"
        college.identity_review_required = False
        db.commit()
        db.close()
        changed = self.client.put(
            f"/api/colleges/{college_id}",
            json={
                **college_data,
                "collegeName": f"Renamed College {self.test_key}",
            },
        )
        self.assertEqual(changed.status_code, 200, changed.text)
        self.assertEqual(changed.json()["organizationVerificationStatus"], "Pending")
        self.assertTrue(changed.json()["identityReviewRequired"])

    def test_student_job_eligibility_saved_jobs_and_applications(self) -> None:
        student_email = f"career-student-{self.test_key}@example.edu"
        roster = self.client.post(
            "/api/students",
            json={
                "name": "Career Student",
                "email": student_email,
                "department": "Computer Science",
                "year": "2027",
                "phone": "+1 (415) 555-0191",
                "status": "Active",
                "backlogCount": 0,
            },
        )
        self.assertEqual(roster.status_code, 201, roster.text)
        student_id = roster.json()["id"]
        profile = self.client.put(
            f"/api/students/{student_id}/profile",
            json={
                "fullName": "Career Student",
                "email": student_email,
                "phone": "+1 (415) 555-0191",
                "department": "Computer Science",
                "graduationYear": "2027",
                "cgpa": "8.5",
                "skills": "Python, SQL",
                "backlogCount": 0,
            },
        )
        self.assertEqual(profile.status_code, 200, profile.text)

        job = self.client.post(
            "/api/jobs",
            json={
                "title": f"Eligible role {self.test_key}",
                "company": "Career Company",
                "location": "Remote",
                "jobType": "Graduate Trainee",
                "workMode": "Remote",
                "salary": "7 LPA",
                "eligibility": "Computer Science graduates",
                "description": "A role matching the student's recorded profile.",
                "deadline": "2099-12-31",
                "status": "Active",
                "requiredSkills": ["Python"],
                "requiredBranches": ["Computer Science"],
                "graduationYears": ["2027"],
                "minCgpa": 7.0,
                "maxBacklogs": 0,
                "experienceLevel": "Fresher",
                "workMode": "Remote",
                "targetCollegeIds": [self.college.id],
            },
        )
        self.assertEqual(job.status_code, 201, job.text)
        self.assertEqual(job.json()["targetCollegeIds"], [self.college.id])

        registration = self.client.post(
            "/api/auth/register",
            json={
                "fullName": "Career Student",
                "email": student_email,
                "phone": "+1 (415) 555-0191",
                "password": "student-password",
                "role": "Student",
            },
        )
        self.assertEqual(registration.status_code, 201, registration.text)
        self.assertEqual(registration.json()["collegeId"], self.college.id)
        token = self.client.post(
            "/api/auth/login",
            json={"email": student_email, "password": "student-password"},
        ).json()["accessToken"]
        student_headers = {"Authorization": f"Bearer {token}"}

        opportunities = self.client.get(
            "/api/jobs/active", headers=student_headers
        )
        self.assertEqual(opportunities.status_code, 200, opportunities.text)
        self.assertEqual([item["id"] for item in opportunities.json()], [job.json()["id"]])

        saved = self.client.post(
            "/api/opportunities/saved",
            headers=student_headers,
            json={"jobId": job.json()["id"]},
        )
        self.assertEqual(saved.status_code, 201, saved.text)
        self.assertEqual(
            self.client.post(
                "/api/opportunities/saved",
                headers=student_headers,
                json={"jobId": job.json()["id"]},
            ).status_code,
            409,
        )
        self.assertEqual(
            [item["id"] for item in self.client.get(
                "/api/opportunities/saved", headers=student_headers
            ).json()],
            [saved.json()["id"]],
        )

        application = self.client.post(
            "/api/applications",
            headers=student_headers,
            json={"jobId": job.json()["id"], "coverLetter": "I meet the criteria."},
        )
        self.assertEqual(application.status_code, 201, application.text)
        self.assertEqual(application.json()["status"], "Applied")
        self.assertEqual(
            self.client.post(
                "/api/applications",
                headers=student_headers,
                json={"jobId": job.json()["id"]},
            ).status_code,
            409,
        )
        self.assertEqual(
            self.client.patch(
                f"/api/applications/{application.json()['id']}/status",
                headers=student_headers,
                json={"status": "Shortlisted"},
            ).status_code,
            403,
        )
        updated_application = self.client.patch(
            f"/api/applications/{application.json()['id']}/status",
            headers=self.client.headers,
            json={"status": "Under Review"},
        )
        self.assertEqual(updated_application.status_code, 200, updated_application.text)
        self.assertEqual(updated_application.json()["status"], "Under Review")
        history = self.client.get(
            f"/api/applications/{application.json()['id']}/history",
            headers=student_headers,
        )
        self.assertEqual(history.status_code, 200, history.text)
        self.assertEqual([item["status"] for item in history.json()], ["Applied", "Under Review"])
        self.assertEqual(
            self.client.get(
                "/api/applications/me", headers=student_headers
            ).json()[0]["id"],
            application.json()["id"],
        )

        other_email = f"other-career-student-{self.test_key}@example.edu"
        other_roster = self.client.post(
            "/api/students",
            json={
                "name": "Other Career Student",
                "email": other_email,
                "department": "Engineering",
                "year": "2028",
                "phone": "+1 (415) 555-0192",
            },
        )
        self.assertEqual(other_roster.status_code, 201, other_roster.text)
        other_registration = self.client.post(
            "/api/auth/register",
            json={
                "fullName": "Other Career Student",
                "email": other_email,
                "phone": "+1 (415) 555-0192",
                "password": "student-password",
                "role": "Student",
            },
        )
        self.assertEqual(other_registration.status_code, 201, other_registration.text)
        other_token = self.client.post(
            "/api/auth/login",
            json={"email": other_email, "password": "student-password"},
        ).json()["accessToken"]
        other_headers = {"Authorization": f"Bearer {other_token}"}
        self.assertEqual(
            self.client.get(
                "/api/opportunities/saved", headers=other_headers
            ).json(),
            [],
        )
        self.assertEqual(
            self.client.delete(
                f"/api/opportunities/saved/{saved.json()['id']}",
                headers=other_headers,
            ).status_code,
            404,
        )
        self.assertEqual(
            self.client.get(
                f"/api/jobs/{job.json()['id']}/applications",
                headers=self.client.headers,
            ).status_code,
            200,
        )
        for application_status in ("Shortlisted", "Interview", "Offered"):
            response = self.client.patch(
                f"/api/applications/{application.json()['id']}/status",
                headers=self.client.headers,
                json={"status": application_status},
            )
            self.assertEqual(response.status_code, 200, response.text)
        accepted = self.client.post(
            f"/api/applications/{application.json()['id']}/decision",
            headers=student_headers,
            json={"status": "Accepted"},
        )
        self.assertEqual(accepted.status_code, 200, accepted.text)
        self.assertEqual(accepted.json()["status"], "Accepted")
        placements = self.client.get("/api/tpo/placements")
        self.assertEqual(placements.status_code, 200, placements.text)
        self.assertEqual([item["id"] for item in placements.json()], [application.json()["id"]])

    def test_student_roster_pagination_filters_and_team_scope(self) -> None:
        students = []
        for index, (department, year, student_status) in enumerate(
            (
                ("Computer Science", "2027", "Active"),
                ("Computer Science", "2028", "Inactive"),
                ("Engineering", "2027", "Active"),
            )
        ):
            response = self.client.post(
                "/api/students",
                json={
                    "name": f"Roster {index} {self.test_key}",
                    "email": f"roster-{index}-{self.test_key}@example.edu",
                    "department": department,
                    "year": year,
                    "phone": f"+1 (415) 555-01{20 + index:02d}",
                    "status": student_status,
                },
            )
            self.assertEqual(response.status_code, 201, response.text)
            students.append(response.json())

        page = self.client.get(
            "/api/students", params={"page": 1, "pageSize": 2}
        )
        self.assertEqual(page.status_code, 200, page.text)
        self.assertEqual(len(page.json()), 2)
        self.assertEqual(page.headers["X-Total-Count"], "3")
        self.assertEqual(page.headers["X-Page"], "1")
        filtered = self.client.get(
            "/api/students",
            params={
                "branch": "computer science",
                "graduationYear": "2028",
                "profileStatus": "Inactive",
            },
        )
        self.assertEqual([student["id"] for student in filtered.json()], [students[1]["id"]])
        self.assertEqual(
            self.client.get(
                f"/api/students/{students[1]['id']}"
            ).json()["status"],
            "Inactive",
        )

        member = self.client.post(
            "/api/placement-team",
            json={
                "name": "Original Coordinator",
                "email": f"coordinator-{self.test_key}@example.edu",
                "phone": "+1 (415) 555-0130",
                "role": "Coordinator",
            },
        )
        self.assertEqual(member.status_code, 201, member.text)
        updated = self.client.put(
            f"/api/placement-team/{member.json()['id']}",
            json={
                "name": "Updated Coordinator",
                "email": f"coordinator-updated-{self.test_key}@example.edu",
                "phone": "+1 (415) 555-0131",
                "role": "Placement Officer",
            },
        )
        self.assertEqual(updated.status_code, 200, updated.text)
        self.assertEqual(updated.json()["name"], "Updated Coordinator")

        db = self.session_factory()
        other_college = College(college_name=f"Team Scope {self.test_key}")
        db.add(other_college)
        db.flush()
        other_tpo = User(
            full_name="Other TPO",
            email=f"team-scope-{self.test_key}@example.edu",
            phone="+1 415 555 0132",
            password_hash=hash_password("test-password"),
            role="TPO",
            college_id=other_college.id,
        )
        db.add(other_tpo)
        db.commit()
        other_tpo_id = other_tpo.id
        db.close()
        db = self.session_factory()
        other_tpo = db.query(User).filter(User.id == other_tpo_id).one()
        self.authenticate(other_tpo)
        db.close()
        other_member = self.client.post(
            "/api/placement-team",
            json={
                "name": "Other College Coordinator",
                "email": f"other-coordinator-{self.test_key}@example.edu",
                "phone": "+1 (415) 555-0133",
                "role": "Coordinator",
            },
        )
        self.assertEqual(other_member.status_code, 201, other_member.text)
        self.authenticate(self.tpo)
        self.assertEqual(
            self.client.put(
                f"/api/placement-team/{other_member.json()['id']}",
                json={
                    "name": "Unauthorized Edit",
                    "email": f"unauthorized-edit-{self.test_key}@example.edu",
                    "phone": "+1 (415) 555-0134",
                    "role": "Coordinator",
                },
            ).status_code,
            403,
        )

    def test_platform_admin_authorization_and_college_review_history(self) -> None:
        self.assertEqual(
            self.client.get("/api/admin/dashboard/stats").status_code, 403
        )
        admin = self.create_user(
            "PlatformAdmin", f"platform-admin-{self.test_key}@example.edu"
        )
        self.authenticate(admin)

        stats = self.client.get("/api/admin/dashboard/stats")
        self.assertEqual(stats.status_code, 200, stats.text)
        self.assertEqual(stats.json()["totalColleges"], 1)

        approved = self.client.post(
            f"/api/admin/colleges/{self.college.id}/approve"
        )
        self.assertEqual(approved.status_code, 200, approved.text)
        self.assertEqual(approved.json()["status"], "Verified")

        detail = self.client.get(f"/api/admin/colleges/{self.college.id}")
        self.assertEqual(detail.status_code, 200, detail.text)
        self.assertEqual(
            detail.json()["organizationVerificationStatus"], "Verified"
        )
        self.assertEqual(
            detail.json()["verificationHistory"][0]["adminUserId"], admin.id
        )

        settings = self.client.patch(
            "/api/admin/settings",
            json={"minimumPasswordLength": 12, "maintenanceMode": True},
        )
        self.assertEqual(settings.status_code, 200, settings.text)
        self.assertEqual(settings.json()["minimumPasswordLength"], 12)
        self.assertTrue(settings.json()["maintenanceMode"])

    def test_refresh_rejects_student_without_active_roster_record(self) -> None:
        email = f"inactive-student-{self.test_key}@example.edu"
        db = self.session_factory()
        db.add(
            Student(
                full_name="Inactive Student",
                email=email,
                phone="+1 415 555 0140",
                department="Engineering",
                graduation_year="2028",
                status="Active",
                college_id=self.college.id,
            )
        )
        db.add(
            User(
                full_name="Inactive Student",
                email=email,
                phone="+1 415 555 0140",
                password_hash=hash_password("test-password"),
                role="Student",
                college_id=self.college.id,
                account_status="Active",
                is_active=True,
                email_verification_status="Verified",
            )
        )
        db.commit()
        student_id = (
            db.query(Student.id).filter(Student.email == email).scalar()
        )
        db.close()

        login = self.client.post(
            "/api/auth/login",
            json={"email": email, "password": "test-password"},
        )
        self.assertEqual(login.status_code, 200, login.text)

        db = self.session_factory()
        db.query(Student).filter(Student.id == student_id).update(
            {Student.status: "Inactive"}
        )
        db.commit()
        db.close()

        refreshed = self.client.post(
            "/api/auth/refresh",
            json={"refreshToken": login.json()["refreshToken"]},
        )
        self.assertEqual(refreshed.status_code, 401, refreshed.text)

    def test_refresh_rotation_and_logout_revoke_tokens(self) -> None:
        login = self.client.post(
            "/api/auth/login",
            json={"email": self.tpo.email, "password": "test-password"},
        )
        self.assertEqual(login.status_code, 200, login.text)
        original_refresh = login.json()["refreshToken"]
        rotated = self.client.post(
            "/api/auth/refresh", json={"refreshToken": original_refresh}
        )
        self.assertEqual(rotated.status_code, 200, rotated.text)
        self.assertNotEqual(rotated.json()["refreshToken"], original_refresh)

        replay = self.client.post(
            "/api/auth/refresh", json={"refreshToken": original_refresh}
        )
        self.assertEqual(replay.status_code, 401)
        self.assertEqual(
            self.client.post(
                "/api/auth/refresh",
                json={"refreshToken": rotated.json()["refreshToken"]},
            ).status_code,
            401,
        )

        second_login = self.client.post(
            "/api/auth/login",
            json={"email": self.tpo.email, "password": "test-password"},
        )
        self.assertEqual(second_login.status_code, 200, second_login.text)
        logout = self.client.post(
            "/api/auth/logout",
            headers={
                "Authorization": f"Bearer {second_login.json()['accessToken']}"
            },
            json={"refreshToken": second_login.json()["refreshToken"]},
        )
        self.assertEqual(logout.status_code, 200, logout.text)
        self.assertEqual(
            self.client.get(
                "/api/auth/me",
                headers={
                    "Authorization": f"Bearer {second_login.json()['accessToken']}"
                },
            ).status_code,
            401,
        )

    def test_hr_registration_private_company_upload_and_admin_verification(self) -> None:
        previous_directory = os.environ.get("TPP_PRIVATE_STORAGE_DIR")
        with tempfile.TemporaryDirectory() as upload_directory:
            os.environ["TPP_PRIVATE_STORAGE_DIR"] = upload_directory
            try:
                email = f"hr-{self.test_key}@example.com"
                registration = self.client.post(
                    "/api/auth/register",
                    json={
                        "fullName": "Test HR",
                        "email": email,
                        "phone": "+1 (415) 555-0188",
                        "password": "strong-password",
                        "designation": "Recruiter",
                        "role": "HR",
                        "company": {
                            "companyName": f"Company {self.test_key}",
                            "website": "https://company.example",
                            "industry": "Technology",
                            "companySize": "50-100",
                            "headquarters": "Example City",
                            "country": "Example Country",
                            "recruitmentEmail": f"jobs-{self.test_key}@example.com",
                        },
                    },
                )
                self.assertEqual(registration.status_code, 201, registration.text)
                company_id = registration.json()["companyId"]
                login = self.client.post(
                    "/api/auth/login",
                    json={"email": email, "password": "strong-password"},
                )
                self.assertEqual(login.status_code, 200, login.text)
                hr_headers = {
                    "Authorization": f"Bearer {login.json()['accessToken']}"
                }

                blocked = self.client.get("/api/jobs", headers=hr_headers)
                self.assertEqual(blocked.status_code, 401)
                uploaded = self.client.put(
                    "/api/companies/me/verification-document",
                    headers=hr_headers,
                    files={"file": ("proof.pdf", b"%PDF-1.7\n", "application/pdf")},
                )
                self.assertEqual(uploaded.status_code, 200, uploaded.text)
                self.assertEqual(uploaded.json()["status"], "Pending")
                self.assertNotIn("verificationDocumentStorageKey", uploaded.json())
                self.assertEqual(
                    uploaded.json()["recruitmentEmail"],
                    f"jobs-{self.test_key}@example.com",
                )

                admin = self.create_user(
                    "PlatformAdmin", f"company-admin-{self.test_key}@example.edu"
                )
                admin_headers = {
                    "Authorization": f"Bearer {create_access_token(admin.id)}"
                }
                self.assertEqual(
                    self.client.get(
                        f"/api/admin/companies/{company_id}/verification-document",
                        headers={
                            "Authorization": f"Bearer {create_access_token(self.tpo.id)}"
                        },
                    ).status_code,
                    403,
                )
                document = self.client.get(
                    f"/api/admin/companies/{company_id}/verification-document",
                    headers=admin_headers,
                )
                self.assertEqual(document.status_code, 200)
                self.assertTrue(document.content.startswith(b"%PDF-"))
                self.assertEqual(
                    self.client.post(
                        f"/api/admin/companies/{company_id}/request-corrections",
                        headers=admin_headers,
                        json={"notes": "Please update company information"},
                    ).status_code,
                    200,
                )
                corrected = self.client.put(
                    "/api/companies/me",
                    headers=hr_headers,
                    json={
                        "companyName": f"Company {self.test_key}",
                        "website": "https://company.example",
                        "industry": "Software",
                        "companySize": "50-100",
                        "headquarters": "Example City",
                        "country": "Example Country",
                        "recruitmentEmail": f"jobs-{self.test_key}@example.com",
                    },
                )
                self.assertEqual(corrected.status_code, 200, corrected.text)
                self.assertEqual(corrected.json()["status"], "Pending")
                self.assertEqual(
                    self.client.post(
                        f"/api/admin/companies/{company_id}/approve",
                        headers=admin_headers,
                    ).status_code,
                    200,
                )
                verified_login = self.client.post(
                    "/api/auth/login",
                    json={"email": email, "password": "strong-password"},
                )
                self.assertEqual(verified_login.status_code, 200, verified_login.text)
            finally:
                if previous_directory is None:
                    os.environ.pop("TPP_PRIVATE_STORAGE_DIR", None)
                else:
                    os.environ["TPP_PRIVATE_STORAGE_DIR"] = previous_directory

    def test_email_verification_and_password_reset_revoke_sessions(self) -> None:
        db = self.session_factory()
        db.add(
            PlatformSetting(
                id=1,
                require_email_verification=True,
                require_tpo_hr_approval=True,
            )
        )
        db.commit()
        db.close()
        messages: list[str] = []
        email = f"verified-tpo-{self.test_key}@example.edu"
        registration_body: dict[str, object] = {
            "fullName": "Verified TPO",
            "email": email,
            "phone": "+1 (415) 555-0199",
            "password": "strong-password",
            "role": "TPO",
            "registrationKey": os.environ["TPO_REGISTRATION_KEY"],
            "designation": "Placement Officer",
            "college": {
                "collegeName": f"Verified College {self.test_key}",
                "collegeType": "Engineering",
                "address": "Address",
                "city": "City",
                "state": "State",
                "university": "Example University",
                "departments": "Computer Science",
                "graduationYears": "2027, 2028",
                "placementContact": "Placement Officer",
                "placementEmail": f"placement-{self.test_key}@example.edu",
                "placementPhone": "+1 (415) 555-0191",
            },
        }
        with patch(
            "backend.api.routes.auth.send_auth_email",
            side_effect=lambda recipient, subject, body: messages.append(body) or True,
        ):
            registered = self.client.post("/api/auth/register", json=registration_body)
        self.assertEqual(registered.status_code, 201, registered.text)
        self.assertEqual(registered.json()["accountStatus"], "PendingEmail")
        admin = self.create_user(
            "PlatformAdmin", f"verification-admin-{self.test_key}@example.edu"
        )
        approved = self.client.post(
            f"/api/admin/colleges/{registered.json()['collegeId']}/approve",
            headers={"Authorization": f"Bearer {create_access_token(admin.id)}"},
        )
        self.assertEqual(approved.status_code, 200, approved.text)
        verify_token = parse_qs(urlparse(messages[-1].split()[-1]).query)["token"][0]
        verification = self.client.post(
            "/api/auth/verify-email", json={"token": verify_token}
        )
        self.assertEqual(verification.status_code, 200, verification.text)
        login = self.client.post(
            "/api/auth/login",
            json={"email": email, "password": "strong-password"},
        )
        self.assertEqual(login.status_code, 200, login.text)
        access_token = login.json()["accessToken"]

        with patch(
            "backend.api.routes.auth.send_auth_email",
            side_effect=lambda recipient, subject, body: messages.append(body) or True,
        ):
            reset_request = self.client.post(
                "/api/auth/forgot-password", json={"email": email}
            )
        self.assertEqual(reset_request.status_code, 200, reset_request.text)
        self.assertNotIn("token", reset_request.json()["message"].lower())
        reset_token = parse_qs(urlparse(messages[-1].split()[-1]).query)["token"][0]
        reset = self.client.post(
            "/api/auth/reset-password",
            json={"token": reset_token, "newPassword": "new-strong-password"},
        )
        self.assertEqual(reset.status_code, 200, reset.text)
        self.assertEqual(
            self.client.get(
                "/api/auth/me",
                headers={"Authorization": f"Bearer {access_token}"},
            ).status_code,
            401,
        )
        self.assertEqual(
            self.client.post(
                "/api/auth/login",
                json={"email": email, "password": "strong-password"},
            ).status_code,
            401,
        )
        self.assertEqual(
            self.client.post(
                "/api/auth/login",
                json={"email": email, "password": "new-strong-password"},
            ).status_code,
            200,
        )


if __name__ == "__main__":
    unittest.main()
