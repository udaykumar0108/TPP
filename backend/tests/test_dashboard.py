from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.dependencies.auth import get_current_user
from app.main import app
from app.models.application import Application
from app.models.college import College, CollegeStatus
from app.models.jobs import Job, JobStatus
from app.models.opportunity import Opportunity, OpportunityType
from app.models.placement import Placement
from app.models.student import Student
from app.models.student_profile import StudentProfile
from app.models.tpo_profile import TPOProfile
from app.models.user import AccountStatus, User, UserRole


def _test_database():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    session = sessionmaker(bind=engine, expire_on_commit=False)()
    return engine, session


def _request_stats(session, user):
    def override_get_db():
        yield session

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = lambda: user
    try:
        with TestClient(app) as client:
            return client.get("/api/dashboard/stats")
    finally:
        app.dependency_overrides.clear()


def test_student_dashboard_stats_work_without_a_legacy_student_row():
    engine, session = _test_database()
    student = User(
        full_name="Demo Student",
        email="demo.student@example.com",
        password_hash="not-used",
        role=UserRole.STUDENT,
        account_status=AccountStatus.ACTIVE,
    )
    session.add(student)
    session.commit()

    try:
        response = _request_stats(session, student)

        assert response.status_code == 200
        assert response.json() == {
            "totalStudents": 0,
            "upcomingEvents": 0,
            "careerOpportunities": 0,
            "totalApplications": 0,
            "shortlistedApplications": 0,
            "recordedPlacements": 0,
        }
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


def test_tpo_dashboard_stats_use_its_college_data():
    engine, session = _test_database()
    now = datetime.now(timezone.utc)
    college = College(
        college_name="Dashboard Test College",
        status=CollegeStatus.APPROVED,
    )
    tpo = User(
        full_name="Demo TPO",
        email="demo.tpo@example.com",
        password_hash="not-used",
        role=UserRole.TPO,
        account_status=AccountStatus.ACTIVE,
    )
    student_user = User(
        full_name="Demo Student",
        email="demo.student@example.com",
        password_hash="not-used",
        role=UserRole.STUDENT,
        account_status=AccountStatus.ACTIVE,
    )
    session.add_all([college, tpo, student_user])
    session.flush()
    session.add_all(
        [
            TPOProfile(
                user_id=tpo.id,
                college_id=college.id,
                designation="Placement Officer",
            ),
            StudentProfile(
                user_id=student_user.id,
                college_id=college.id,
                branch="Computer Science",
                graduation_year=2027,
            ),
        ]
    )
    student = Student(
        college_id=college.id,
        full_name="Demo Student",
        roll_number="DASH-001",
        email=student_user.email,
        branch="Computer Science",
        graduation_year="2027",
    )
    session.add(student)
    job = Job(
        company_id=1,
        company_name="Dashboard Test Company",
        recruiter_id=tpo.id,
        title="Dashboard Test Role",
        description="A job used to test the dashboard endpoint.",
        employment_type="Full-time",
        work_mode="Remote",
        location="Remote",
        application_deadline=now + timedelta(days=14),
        status=JobStatus.OPEN,
    )
    session.add(job)
    session.flush()
    application = Application(
        job_id=job.id,
        student_id=student.id,
        status="INTERVIEW",
    )
    event = Opportunity(
        provider_id=tpo.id,
        opportunity_type=OpportunityType.EVENT.value,
        title="Dashboard Test Event",
        description="A published event used to test dashboard counts.",
        starts_at=now + timedelta(days=2),
        is_published=True,
    )
    session.add_all([application, event])
    session.flush()
    session.add(Placement(application_id=application.id))
    session.commit()

    try:
        response = _request_stats(session, tpo)

        assert response.status_code == 200
        assert response.json() == {
            "totalStudents": 1,
            "upcomingEvents": 1,
            "careerOpportunities": 1,
            "totalApplications": 1,
            "shortlistedApplications": 1,
            "recordedPlacements": 1,
        }
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)
        engine.dispose()
