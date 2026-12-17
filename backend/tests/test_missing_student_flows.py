from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.auth import get_current_user
from app.database import Base, get_db
from app.main import app
from app.models import (
    AccountStatus,
    College,
    CollegeStatus,
    Company,
    CompanyStatus,
    HRProfile,
    Job,
    JobStatus,
    Student,
    TPOProfile,
    User,
    UserRole,
)


def test_student_profile_job_and_tpo_placement_flows(tmp_path, monkeypatch):
    monkeypatch.setenv("TPP_PRIVATE_STORAGE_DIR", str(tmp_path))
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    session_factory = sessionmaker(bind=engine, expire_on_commit=False)
    session = session_factory()
    college = College(
        college_name="Approved Test College",
        status=CollegeStatus.APPROVED,
    )
    student_user = User(
        full_name="Demo Student",
        email="demo.student@example.com",
        password_hash="not-used",
        role=UserRole.STUDENT,
        account_status=AccountStatus.ACTIVE,
    )
    tpo_user = User(
        full_name="Demo TPO",
        email="demo.tpo@example.com",
        password_hash="not-used",
        role=UserRole.TPO,
        account_status=AccountStatus.ACTIVE,
    )
    hr_user = User(
        full_name="Demo HR",
        email="demo.hr@example.com",
        password_hash="not-used",
        role=UserRole.HR,
        account_status=AccountStatus.ACTIVE,
    )
    company = Company(
        company_name="Test Company",
        website="https://company.example.test",
        industry="Technology",
        headquarters="Test City",
        country="Test Country",
        status=CompanyStatus.APPROVED,
    )
    session.add_all([college, student_user, tpo_user, hr_user, company])
    session.flush()
    session.add_all(
        [
            TPOProfile(user_id=tpo_user.id, college_id=college.id),
            HRProfile(
                user_id=hr_user.id,
                company_id=company.id,
                recruitment_email=hr_user.email,
            ),
        ]
    )
    job = Job(
        company_id=company.id,
        company_name="Test Company",
        recruiter_id=tpo_user.id,
        title="Software Engineer",
        description="A test job for the student opportunity flow.",
        employment_type="Full-time",
        work_mode="Remote",
        location="Remote",
        application_deadline=datetime.now(timezone.utc) + timedelta(days=10),
        status=JobStatus.OPEN,
    )
    session.add(job)
    session.commit()

    def override_get_db():
        yield session

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as client:
            app.dependency_overrides[get_current_user] = lambda: student_user
            profile_response = client.put(
                "/api/students/me/profile",
                json={
                    "fullName": "Demo Student",
                    "email": student_user.email,
                    "college": college.college_name,
                    "rollNumber": "TEST-001",
                    "department": "Computer Science",
                    "graduationYear": "2027",
                    "degree": "B.Tech",
                },
            )
            assert profile_response.status_code == 200
            assert profile_response.json()["rollNumber"] == "TEST-001"

            active_jobs = client.get("/api/jobs/active?jobType=Full-time&workMode=Remote")
            assert active_jobs.status_code == 200
            assert active_jobs.json()[0]["company"] == "Test Company"
            assert active_jobs.json()[0]["status"] == "Active"

            saved = client.post("/api/opportunities/saved", json={"jobId": job.id})
            assert saved.status_code == 201
            assert saved.json()["job"]["id"] == job.id
            assert client.get("/api/opportunities/saved").json()[0]["jobId"] == job.id
            assert client.delete(
                f"/api/opportunities/saved/{saved.json()['id']}"
            ).status_code == 204

            applied = client.post("/api/applications", json={"jobId": job.id})
            assert applied.status_code == 201
            assert applied.json()["jobTitle"] == "Software Engineer"
            assert client.post(
                "/api/applications", json={"jobId": job.id}
            ).status_code == 409

            resume = client.put(
                "/api/students/me/resume",
                files={"file": ("resume.pdf", b"%PDF-1.4\nresume", "application/pdf")},
            )
            assert resume.status_code == 200
            downloaded = client.get("/api/students/me/resume")
            assert downloaded.status_code == 200
            assert downloaded.content.startswith(b"%PDF-1.4")

            app.dependency_overrides[get_current_user] = lambda: tpo_user
            verified_companies = client.get("/api/organizations/companies")
            assert verified_companies.status_code == 200
            assert verified_companies.json()[0]["companyName"] == "Test Company"
            app.dependency_overrides[get_current_user] = lambda: hr_user
            verified_colleges = client.get("/api/organizations/colleges")
            assert verified_colleges.status_code == 200
            connection = client.post(
                "/api/connections",
                json={"collegeId": college.id, "message": "Campus hiring request"},
            )
            assert connection.status_code == 201
            assert connection.json()["companyName"] == "Test Company"
            assert client.get("/api/connections/sent").json()[0]["status"] == "PENDING"

            app.dependency_overrides[get_current_user] = lambda: tpo_user
            received_connections = client.get("/api/connections/received")
            assert received_connections.status_code == 200
            assert received_connections.json()[0]["collegeName"] == college.college_name
            accepted_connection = client.post(
                f"/api/connections/{connection.json()['id']}/accept",
                json={"message": "Approved"},
            )
            assert accepted_connection.status_code == 200
            assert accepted_connection.json()["status"] == "ACCEPTED"
            deactivated_connection = client.post(
                f"/api/connections/{connection.json()['id']}/deactivate"
            )
            assert deactivated_connection.status_code == 200
            assert deactivated_connection.json()["status"] == "INACTIVE"

            college_profile = client.get("/api/colleges/me")
            assert college_profile.status_code == 200
            assert college_profile.json()["collegeName"] == college.college_name
            saved_college_profile = client.put(
                f"/api/colleges/{college.id}",
                json={
                    "collegeName": college.college_name,
                    "collegeCode": "TEST-001",
                    "institutionEmail": "office@example.test",
                    "website": "https://college.example.test",
                    "collegeType": "Engineering",
                    "university": "Test University",
                    "address": "1 College Road",
                    "city": "Test City",
                    "state": "Test State",
                    "departments": "Computer Science, Information Technology",
                    "graduationYears": "2027, 2028",
                    "placementContact": "Placement Office",
                    "placementEmail": "placement@example.test",
                    "placementPhone": "+14155550125",
                },
            )
            assert saved_college_profile.status_code == 200
            assert saved_college_profile.json()["placementEmail"] == "placement@example.test"
            logo = client.put(
                "/api/colleges/me/logo",
                files={"file": ("college.png", b"\x89PNG\r\n\x1a\n", "image/png")},
            )
            assert logo.status_code == 200
            assert client.get("/api/colleges/me/logo").content == b"\x89PNG\r\n\x1a\n"
            verification = client.put(
                "/api/colleges/me/verification-document",
                files={"file": ("verification.pdf", b"%PDF-1.4\nverification", "application/pdf")},
            )
            assert verification.status_code == 200
            assert client.get("/api/colleges/me/verification-document").content.startswith(b"%PDF-1.4")

            roster = client.get("/api/students?page=1&pageSize=25&sortBy=name")
            assert roster.status_code == 200
            assert roster.headers["X-Total-Count"] == "1"
            roster_student = roster.json()[0]
            assert roster_student["name"] == "Demo Student"
            assert roster_student["department"] == "Computer Science"

            student_profile = client.get(f"/api/students/{roster_student['id']}/profile")
            assert student_profile.status_code == 200
            assert student_profile.json()["fullName"] == "Demo Student"
            student_applications = client.get(
                f"/api/students/{roster_student['id']}/applications"
            )
            assert student_applications.status_code == 200
            assert student_applications.json()[0]["jobTitle"] == "Software Engineer"

            added_student = client.post(
                "/api/students",
                json={
                    "name": "Second Student",
                    "email": "second.student@example.com",
                    "department": "Information Technology",
                    "year": "2028",
                    "phone": "+14155550124",
                    "status": "Active",
                },
            )
            assert added_student.status_code == 201
            updated_student = client.put(
                f"/api/students/{added_student.json()['id']}",
                json={
                    "name": "Second Student",
                    "email": "second.student@example.com",
                    "department": "Information Technology",
                    "year": "2028",
                    "phone": "+14155550124",
                    "status": "Inactive",
                },
            )
            assert updated_student.status_code == 200
            assert updated_student.json()["status"] == "Inactive"
            inactive_roster = client.get("/api/students?profileStatus=Inactive")
            assert inactive_roster.status_code == 200
            assert [item["id"] for item in inactive_roster.json()] == [
                added_student.json()["id"]
            ]
            assert client.delete(
                f"/api/students/{added_student.json()['id']}"
            ).status_code == 204

            member = client.post(
                "/api/placement-team",
                json={
                    "name": "Placement Coordinator",
                    "email": "coordinator@example.test",
                    "phone": "+14155550123",
                    "role": "Coordinator",
                },
            )
            assert member.status_code == 201
            assert client.get("/api/placement-team").json()[0]["email"] == "coordinator@example.test"
            updated_member = client.put(
                f"/api/placement-team/{member.json()['id']}",
                json={
                    "name": "Senior Placement Coordinator",
                    "email": "coordinator@example.test",
                    "phone": "+14155550123",
                    "role": "Placement Officer",
                },
            )
            assert updated_member.status_code == 200
            assert updated_member.json()["name"] == "Senior Placement Coordinator"

            applicants = client.get(f"/api/jobs/{job.id}/applications?pageSize=100")
            assert applicants.status_code == 200
            assert applicants.json()[0]["status"] == "Applied"
            assert client.get(
                f"/api/jobs/{job.id}/applicants?pageSize=100"
            ).json()[0]["id"] == applicants.json()[0]["id"]
            updated = client.patch(
                f"/api/applications/{applicants.json()[0]['id']}/status",
                json={"status": "Shortlisted"},
            )
            assert updated.status_code == 200
            assert updated.json()["status"] == "Shortlisted"

            app.dependency_overrides[get_current_user] = lambda: hr_user
            hr_applications = client.get("/api/hr/applications/?limit=100")
            assert hr_applications.status_code == 200
            assert hr_applications.json()[0]["college"] == college.college_name
            assert hr_applications.json()[0]["interview"] is None
            starts_at = datetime.now(timezone.utc) + timedelta(days=2)
            ends_at = starts_at + timedelta(hours=1)
            scheduled_interview = client.post(
                "/api/interviews",
                json={
                    "applicationId": applied.json()["id"],
                    "roundName": "Technical",
                    "startsAt": starts_at.isoformat(),
                    "endsAt": ends_at.isoformat(),
                    "mode": "Online",
                    "meetingDetails": "https://meet.example.test/interview",
                    "interviewer": "Recruitment Team",
                    "notes": "Bring a portfolio.",
                },
            )
            assert scheduled_interview.status_code == 201
            assert scheduled_interview.json()["status"] == "SCHEDULED"
            assert scheduled_interview.json()["notes"] == "Bring a portfolio."
            scheduled_application = client.get("/api/hr/applications/?limit=100")
            assert scheduled_application.json()[0]["interview"]["roundName"] == "Technical"

            rescheduled_at = starts_at + timedelta(days=1)
            rescheduled_interview = client.patch(
                f"/api/interviews/{scheduled_interview.json()['id']}",
                json={
                    "startsAt": rescheduled_at.isoformat(),
                    "endsAt": (rescheduled_at + timedelta(hours=1)).isoformat(),
                    "notes": "Bring an updated portfolio.",
                },
            )
            assert rescheduled_interview.status_code == 200
            assert rescheduled_interview.json()["status"] == "RESCHEDULED"
            assert rescheduled_interview.json()["notes"] == "Bring an updated portfolio."

            app.dependency_overrides[get_current_user] = lambda: tpo_user
            accepted = client.patch(
                f"/api/applications/{applicants.json()[0]['id']}/status",
                json={"status": "Accepted"},
            )
            assert accepted.status_code == 200

            interviews = client.get("/api/tpo/interviews/?q=Software")
            assert interviews.status_code == 200
            assert interviews.json()[0]["job_title"] == "Software Engineer"
            tpo_dashboard = client.get("/api/tpo/dashboard/")
            assert tpo_dashboard.status_code == 200
            assert tpo_dashboard.json()["college_name"] == college.college_name
            assert (
                tpo_dashboard.json()["upcoming_interviews"][0]["id"]
                == scheduled_interview.json()["id"]
            )
            interview_details = client.get(
                f"/api/tpo/interviews/{scheduled_interview.json()['id']}"
            )
            assert interview_details.status_code == 200
            assert interview_details.json()["company_name"] == "Test Company"

            app.dependency_overrides[get_current_user] = lambda: student_user
            student_interviews = client.get("/api/interviews")
            assert student_interviews.status_code == 200
            assert student_interviews.json()[0]["roundName"] == "Technical"
            app.dependency_overrides[get_current_user] = lambda: tpo_user
            cancelled_interview = client.post(
                f"/api/interviews/{scheduled_interview.json()['id']}/cancel"
            )
            assert cancelled_interview.status_code == 200
            assert cancelled_interview.json()["status"] == "CANCELLED"

            assert client.delete(
                f"/api/placement-team/{member.json()['id']}"
            ).status_code == 204
            event_date = (datetime.now(timezone.utc) + timedelta(days=2)).date().isoformat()
            event = client.post(
                "/api/events",
                json={
                    "title": "Test Career Fair",
                    "description": "A test student career event.",
                    "date": event_date,
                    "time": "10:00",
                    "venue": "Main Hall",
                    "type": "Career Fair",
                    "status": "Published",
                },
            )
            assert event.status_code == 201

            project = client.post(
                "/api/live-projects",
                json={
                    "title": "Test live project",
                    "clientName": "Test Client",
                    "domain": "Software",
                    "businessDescription": "A project for validating the TPO flow.",
                    "scope": "Build a small demo.",
                    "deliverablesSummary": "Working demo.",
                    "technologies": ["Python"],
                    "duration": "8 weeks",
                    "teamSize": 4,
                    "requiredRoles": ["Developer"],
                    "status": "Published",
                },
            )
            assert project.status_code == 201
            assert project.json()["collegeId"] == college.id

            app.dependency_overrides[get_current_user] = lambda: student_user
            registration = client.post(f"/api/events/{event.json()['id']}/register")
            assert registration.status_code == 201
            assert client.get("/api/live-projects").json()[0]["id"] == project.json()["id"]

            app.dependency_overrides[get_current_user] = lambda: tpo_user
            placements = client.get("/api/tpo/placements?pageSize=100")
            assert placements.status_code == 200
            assert placements.json()[0]["studentEmail"] == student_user.email
    finally:
        app.dependency_overrides.clear()
        session.close()
        Base.metadata.drop_all(bind=engine)
        engine.dispose()
