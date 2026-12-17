from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base
from app.db.session import get_db
from app.dependencies.auth import get_current_user
from app.main import app
from app.models.user import AccountStatus, User, UserRole


def test_platform_admin_can_search_users_without_exposing_password_hash():
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=test_engine)
    test_session = sessionmaker(bind=test_engine, expire_on_commit=False)()

    admin = User(
        full_name="Platform Admin",
        email="admin@example.test",
        password_hash="do-not-return",
        role=UserRole.ADMIN,
        account_status=AccountStatus.ACTIVE,
    )
    hr_user = User(
        full_name="Example HR",
        email="hr@example.test",
        password_hash="also-do-not-return",
        role=UserRole.HR,
        account_status=AccountStatus.PENDING_VERIFICATION,
    )
    test_session.add_all([admin, hr_user])
    test_session.commit()

    def override_get_db():
        yield test_session

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = lambda: admin
    try:
        with TestClient(app) as client:
            response = client.get("/api/admin/users?q=hr%40example.test&page=1&limit=25")

        assert response.status_code == 200
        payload = response.json()
        assert payload["total"] == 1
        assert payload["users"][0]["email"] == "hr@example.test"
        assert payload["users"][0]["role"] == "HR"
        assert "password_hash" not in payload["users"][0]
    finally:
        app.dependency_overrides.clear()
        test_session.close()
        Base.metadata.drop_all(bind=test_engine)
        test_engine.dispose()
