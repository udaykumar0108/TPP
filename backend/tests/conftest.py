
import os
import secrets

import pytest

# Settings and engines are cached at import time. Never inherit the live app URL.
os.environ["DATABASE_URL"] = os.environ.get("TPP_TEST_DATABASE_URL") or "sqlite://"
os.environ["JWT_SECRET_KEY"] = os.environ["SECRET_KEY"] = secrets.token_urlsafe(48)
os.environ["INITIAL_ADMIN_EMAIL"] = "admin@example.com"
os.environ["INITIAL_ADMIN_PASSWORD"] = secrets.token_urlsafe(32)
os.environ.pop("TPP_DASHBOARD_TABLES", None)


from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app
from app.db.session import get_db as get_admin_db


@pytest.fixture(scope="session")
def postgres_schema():
    import backend.models  # Register all original API tables.
    from backend.database import Base as ApiBase, engine

    if not os.environ.get("TPP_TEST_DATABASE_URL") or engine.dialect.name != "postgresql":
        pytest.fail("Set TPP_TEST_DATABASE_URL to a dedicated PostgreSQL test database.")
    ApiBase.metadata.create_all(engine)


@pytest.fixture
def test_client():
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    TestingSessionLocal = sessionmaker(
        autocommit=False,
        autoflush=False,
        bind=test_engine,
    )

    Base.metadata.create_all(bind=test_engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_admin_db] = override_get_db

    try:
        with TestClient(app) as client:
            yield client
    finally:
        app.dependency_overrides.clear()
        Base.metadata.drop_all(bind=test_engine)
        test_engine.dispose()
