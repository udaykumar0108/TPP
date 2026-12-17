from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from uuid import uuid4

from app.core.dependencies import get_current_user
from app.database import Base, get_db
from app.main import app
from app.models import AccountStatus, Company, CompanyStatus, HRProfile, User, UserRole


def test_hr_dashboard_uses_hr_profile_company():
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=test_engine)
    test_session = sessionmaker(
        bind=test_engine,
        autoflush=False,
        expire_on_commit=False,
    )()

    company = Company(
        company_name="Test HR Company",
        website="https://example.test",
        industry="Technology",
        headquarters="Remote",
        country="Test",
        status=CompanyStatus.PENDING_APPROVAL,
    )
    user = User(
        full_name="Test HR",
        email="test-hr@example.test",
        password_hash="not-used",
        role=UserRole.HR,
        account_status=AccountStatus.PENDING_VERIFICATION,
    )
    test_session.add_all([company, user])
    test_session.flush()
    test_session.add(
        HRProfile(
            user_id=user.id,
            company_id=company.id,
            designation="Recruiter",
            recruitment_email=user.email,
        )
    )
    test_session.commit()

    def override_get_db():
        yield test_session

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = lambda: user
    try:
        with TestClient(app) as client:
            response = client.get("/api/hr/dashboard/")

        assert response.status_code == 200
        assert response.json()["company_name"] == "Test HR Company"
        assert response.json()["verification_status"] == "PENDING_APPROVAL"
        assert response.json()["total_jobs"] == 0
        assert response.json()["total_applications"] == 0
        assert response.json()["recent_applications"] == []
    finally:
        app.dependency_overrides.clear()
        test_session.close()
        Base.metadata.drop_all(bind=test_engine)
        test_engine.dispose()


def test_hr_company_profile_reads_updates_and_uploads_verification_document(
    monkeypatch, tmp_path
):
    from app.services import document_service

    monkeypatch.setattr(document_service, "BASE_DIR", tmp_path)
    monkeypatch.setattr(
        document_service,
        "UPLOAD_BASE_DIR",
        tmp_path / "uploads" / "verification",
    )

    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=test_engine)
    test_session = sessionmaker(bind=test_engine, expire_on_commit=False)()

    company = Company(
        company_name="Test Profile Company",
        website="https://example.test",
        industry="Technology",
        headquarters="Remote",
        country="Test",
        status=CompanyStatus.PENDING_APPROVAL,
    )
    user = User(
        full_name="Original HR Name",
        email="test-profile-hr@example.com",
        phone="+15555550199",
        password_hash="not-used",
        role=UserRole.HR,
        account_status=AccountStatus.PENDING_VERIFICATION,
    )
    test_session.add_all([company, user])
    test_session.flush()
    profile = HRProfile(
        user_id=user.id,
        company_id=company.id,
        designation="Recruiter",
        recruitment_email=user.email,
    )
    test_session.add(profile)
    test_session.commit()

    def override_get_db():
        yield test_session

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = lambda: user
    try:
        with TestClient(app) as client:
            response = client.get("/api/hr/company/")
            assert response.status_code == 200
            assert response.json()["hr_contact_name"] == "Original HR Name"
            assert response.json()["hr_designation"] == "Recruiter"

            response = client.patch(
                "/api/hr/company/",
                json={
                    "company_name": "Updated Test Company",
                    "hr_contact_name": "Updated HR Name",
                    "hr_designation": "Talent Lead",
                    "hr_contact_email": "recruitment@example.com",
                },
            )
            assert response.status_code == 200

            response = client.put(
                "/api/hr/company/verification-document",
                files={
                    "verification_document": (
                        "company.pdf",
                        b"%PDF-1.4\nverification test",
                        "application/pdf",
                    )
                },
            )

        assert response.status_code == 200
        assert response.json()["company_name"] == "Updated Test Company"
        assert response.json()["hr_contact_name"] == "Updated HR Name"
        assert response.json()["hr_designation"] == "Talent Lead"
        assert response.json()["hr_contact_email"] == "recruitment@example.com"
        assert response.json()["has_verification_document"] is True
        assert test_session.get(Company, company.id).company_name == "Updated Test Company"
        assert test_session.get(HRProfile, profile.id).recruitment_email == "recruitment@example.com"
        document_path = test_session.get(Company, company.id).verification_document
        assert (tmp_path / document_path).is_file()
    finally:
        app.dependency_overrides.clear()
        test_session.close()
        Base.metadata.drop_all(bind=test_engine)
        test_engine.dispose()


def test_hr_registration_creates_pending_account_and_company():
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
    email = f"hr-{uuid4().hex}@example.com"
    try:
        with TestClient(app) as client:
            response = client.post(
                "/api/auth/register/hr",
                json={
                    "fullName": "Demo Registration HR",
                    "email": email,
                    "phone": "+15555550199",
                    "password": "StrongPass123!",
                    "designation": "Talent Acquisition Manager",
                    "company": {
                        "companyName": "Registration Test Company",
                        "website": "https://example.test",
                        "industry": "Technology",
                        "companySize": "1-10",
                        "headquarters": "Remote",
                        "country": "Test",
                        "recruitmentEmail": email,
                    },
                },
            )

        assert response.status_code == 201
        assert response.json()["email"] == email
        assert response.json()["role"] == "HR"
        assert response.json()["account_status"] == "PENDING_VERIFICATION"
        assert test_session.query(Company).filter_by(
            company_name="Registration Test Company"
        ).count() == 1
    finally:
        app.dependency_overrides.clear()
        test_session.close()
        Base.metadata.drop_all(bind=test_engine)
        test_engine.dispose()
