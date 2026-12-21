from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base
from app.db.session import get_db
from app.main import app
from app.models.college import College, CollegeStatus
from app.models.student_profile import StudentProfile
from app.models.tpo_profile import TPOProfile


def test_hr_registration_form(test_client):
    payload = {
        "fullName": "Registration Tester", "email": "hr-check@example.com",
        "phone": "+919876543210", "designation": "HR", "password": "weak",
        "company": {
            "companyName": "Wipro", "website": "https://wipro.com",
            "industry": "IT", "companySize": "100", "headquarters": "Hyderabad",
            "country": "India", "recruitmentEmail": "recruiting@example.com",
        },
    }
    path = "/api/auth/register/hr"
    rejected = test_client.post(path, json=payload)
    assert rejected.status_code == 422
    assert rejected.json()["detail"][0]["loc"][-1] == "password"
    payload["password"] = "Registration!123"
    accepted = test_client.post(path, json=payload)
    assert accepted.status_code == 201, accepted.text
    assert accepted.json()["role"] == "HR"


def create_test_client():
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=test_engine)
    test_session = sessionmaker(bind=test_engine, expire_on_commit=False)()

    def override_get_db():
        yield test_session

    app.dependency_overrides[get_db] = override_get_db
    return TestClient(app), test_engine, test_session


def test_student_registration_uses_approved_college_and_academic_fields():
    client, test_engine, test_session = create_test_client()
    college = College(
        college_name="Approved College",
        status=CollegeStatus.APPROVED,
    )
    test_session.add(college)
    test_session.commit()

    try:
        colleges_response = client.get("/api/v1/colleges/approved")
        assert colleges_response.status_code == 200
        assert colleges_response.json()[0]["college_code"] is None

        response = client.post(
            "/api/v1/auth/register/student",
            json={
                "fullName": "Student Example",
                "email": "student@example.com",
                "phone": "+14155550123",
                "password": "TestPass123!",
                "collegeId": college.id,
                "rollNumber": "cs-001",
                "degree": "Bachelor of Technology",
                "branch": "Computer Science",
                "graduationYear": 2028,
            },
        )

        assert response.status_code == 201, response.json()
        profile = test_session.query(StudentProfile).one()
        assert profile.college_id == college.id
        assert profile.roll_number == "CS-001"
        assert profile.degree == "Bachelor of Technology"
        assert profile.branch == "Computer Science"
        assert profile.graduation_year == 2028
    finally:
        client.close()
        app.dependency_overrides.clear()
        test_session.close()
        Base.metadata.drop_all(bind=test_engine)
        test_engine.dispose()


def test_tpo_registration_accepts_optional_website_and_document():
    client, test_engine, test_session = create_test_client()
    try:
        response = client.post(
            "/api/v1/auth/register/tpo",
            data={
                "full_name": "TPO Example",
                "email": "tpo@example.com",
                "phone": "+14155550124",
                "password": "TestPass123!",
                "college_name": "New College",
                "college_type": "Engineering",
                "university_name": "Example University",
                "address": "123 College Road",
                "city": "Example City",
                "state": "Example State",
                "designation": "Placement Officer",
                "departments": ["Computer Science", "Electronics"],
                "graduation_years": ["2027", "2028"],
                "placement_office_email": "placement@example.com",
                "placement_office_phone": "+14155550125",
            },
        )

        assert response.status_code == 201, response.json()
        profile = test_session.query(TPOProfile).one()
        college = test_session.query(College).one()
        assert profile.college_id == college.id
        assert college.website is None
        assert college.verification_document is None
        assert college.departments == ["Computer Science", "Electronics"]
        assert college.graduation_years == [2027, 2028]
    finally:
        client.close()
        app.dependency_overrides.clear()
        test_session.close()
        Base.metadata.drop_all(bind=test_engine)
        test_engine.dispose()
