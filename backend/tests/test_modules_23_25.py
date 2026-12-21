import os

os.environ.setdefault("JWT_SECRET_KEY", "test-secret-key-that-is-at-least-32-characters")

import jwt
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.config import get_settings
from app.database import Base, get_db
from app.main import app
from app.models import Notification, NotificationPreference, Opportunity, Participation, Role, User


@pytest.fixture
def api_client():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    test_sessions = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)

    def override_get_db():
        db = test_sessions()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with test_sessions() as db:
        student = User(email="student@test.invalid", role=Role.STUDENT.value)
        provider = User(
            email="provider@test.invalid",
            role=Role.PROVIDER.value,
            provider_approved=True,
        )
        other_provider = User(email="other@test.invalid", role=Role.PROVIDER.value, provider_approved=True)
        unapproved_provider = User(email="unapproved@test.invalid", role=Role.PROVIDER.value)
        db.add_all([student, provider, other_provider, unapproved_provider])
        db.flush()
        opportunity = Opportunity(
            provider_id=provider.id,
            opportunity_type="EVENT",
            title="Demo workshop",
            description="A test event",
            is_published=True,
            requires_approval=True,
            tags=[],
        )
        db.add(opportunity)
        db.commit()
        ids = {
            "student": student.id,
            "provider": provider.id,
            "other_provider": other_provider.id,
            "unapproved_provider": unapproved_provider.id,
            "opportunity": opportunity.id,
        }

    client = TestClient(app)
    yield client, ids, test_sessions
    client.close()
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)
    engine.dispose()


def bearer(user_id: int) -> dict[str, str]:
    token = jwt.encode(
        {"sub": str(user_id)},
        get_settings().jwt_secret_key,
        algorithm=get_settings().jwt_algorithm,
    )
    return {"Authorization": f"Bearer {token}"}


def test_student_registration_is_scoped_and_provider_ownership_is_enforced(api_client):
    client, ids, _ = api_client
    response = client.post(
        f"/api/opportunities/{ids['opportunity']}/register",
        headers=bearer(ids["student"]),
    )
    assert response.status_code == 201
    participation_id = response.json()["id"]
    assert response.json()["status"] == "PENDING"

    duplicate = client.post(
        f"/api/opportunities/{ids['opportunity']}/register",
        headers=bearer(ids["student"]),
    )
    assert duplicate.status_code == 409

    # The organization endpoint requires a linked Provider profile.
    missing_profile = client.get(
        "/api/providers/me/participants",
        headers=bearer(ids["other_provider"]),
    )
    assert missing_profile.status_code == 403

    # These opportunities are owned by user ID, as in the workspace client.
    owner_list = client.get(
        "/api/participations/managed", headers=bearer(ids["provider"])
    )
    assert owner_list.status_code == 200
    assert owner_list.json()["total"] == 1
    forbidden_list = client.get(
        "/api/participations/managed",
        headers=bearer(ids["other_provider"]),
    )
    assert forbidden_list.status_code == 200
    assert forbidden_list.json()["total"] == 0

    forbidden_update = client.patch(
        f"/api/participations/{participation_id}/status",
        json={"status": "APPROVED"},
        headers=bearer(ids["other_provider"]),
    )
    assert forbidden_update.status_code == 404


def test_notifications_and_navigation_are_user_scoped(api_client):
    client, ids, test_sessions = api_client
    with test_sessions() as db:
        db.add(
            Notification(
                recipient_id=ids["student"],
                title="Opportunity alert",
                message="A new event is available.",
                notification_type="OPPORTUNITY_PUBLISHED",
            )
        )
        db.commit()

    student_headers = bearer(ids["student"])
    notifications = client.get("/api/notifications", headers=student_headers)
    assert notifications.status_code == 200
    assert notifications.json()["total"] == 1
    assert client.get("/api/notifications/unread-count", headers=student_headers).json()["count"] == 1

    navigation = client.get("/api/navigation", headers=student_headers).json()
    assert navigation["role"] == "STUDENT"
    assert {item["path"] for item in navigation["items"]} >= {
        "/opportunities",
        "/participations",
        "/notifications",
    }

    other_user = client.get("/api/notifications", headers=bearer(ids["provider"]))
    assert other_user.status_code == 200
    assert other_user.json()["total"] == 0


def test_unauthenticated_module_access_is_rejected(api_client):
    client, ids, _ = api_client
    assert client.get("/api/navigation").status_code == 401
    navigation = client.get("/api/navigation", headers=bearer(ids["unapproved_provider"])).json()
    assert "/provider/participants" not in {item["path"] for item in navigation["items"]}


def test_disabled_notification_preference_suppresses_new_opportunity_alert(api_client):
    client, ids, test_sessions = api_client
    with test_sessions() as db:
        db.add(
            NotificationPreference(
                user_id=ids["student"],
                notification_type="OPPORTUNITY_PUBLISHED",
                enabled=False,
            )
        )
        draft = Opportunity(
            provider_id=ids["provider"],
            opportunity_type="TRAINING",
            title="New course",
            description="Course description",
            is_published=False,
            tags=[],
        )
        db.add(draft)
        db.commit()
        draft_id = draft.id

    published = client.post(
        f"/api/opportunities/{draft_id}/publish",
        headers=bearer(ids["provider"]),
    )
    assert published.status_code == 200
    notifications = client.get("/api/notifications", headers=bearer(ids["student"]))
    assert notifications.json()["total"] == 0


def test_provider_can_manage_owned_participation_and_complete_it(api_client):
    client, ids, _ = api_client
    registration = client.post(
        f"/api/opportunities/{ids['opportunity']}/register",
        headers=bearer(ids["student"]),
    )
    participation_id = registration.json()["id"]
    provider_headers = bearer(ids["provider"])

    approved = client.patch(
        f"/api/participations/{participation_id}/status",
        json={"status": "APPROVED"},
        headers=provider_headers,
    )
    assert approved.status_code == 200
    assert approved.json()["status"] == "APPROVED"

    attendance = client.post(
        f"/api/participations/{participation_id}/attendance",
        json={"attendance": "PRESENT"},
        headers=provider_headers,
    )
    assert attendance.status_code == 200
    assert attendance.json()["attendance"] == "PRESENT"

    completed = client.post(
        f"/api/participations/{participation_id}/complete",
        json={"certificate_reference": "certificates/demo.pdf"},
        headers=provider_headers,
    )
    assert completed.status_code == 200
    assert completed.json()["status"] == "COMPLETED"
    assert completed.json()["progress"] == 100
    assert completed.json()["certificate_reference"] == "certificates/demo.pdf"
