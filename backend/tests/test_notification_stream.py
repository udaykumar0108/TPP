from contextlib import closing

from app.core.security import create_access_token
from app.database import get_db
from app.main import app
from app.models import Notification, User
from app.services import notification_stream


def test_committed_activity_and_read_state_reach_open_inbox(test_client, monkeypatch):
    factory = app.dependency_overrides[get_db]
    with closing(factory()) as sessions:
        db = next(sessions)
        user = User(email="stream@example.com", role="STUDENT")
        db.add(user)
        db.commit()
        uid = user.id
        token = create_access_token(uid, "STUDENT")
        monkeypatch.setattr(notification_stream, "SessionLocal", lambda: type(db)(bind=db.get_bind()))
        with test_client.websocket_connect("/api/notifications/stream") as socket:
            socket.send_text(token)
            assert socket.receive_json()["count"] == 0
            db.add(Notification(recipient_id=uid, title="Test", message="Updated", notification_type="TEST"))
            db.commit()
            assert socket.receive_json()["count"] == 1
            response = test_client.patch("/api/notifications/read-all",
                                         headers={"Authorization": "Bearer " + token})
            assert response.json() == {"updated": 1}
            assert socket.receive_json()["count"] == 0


def test_invalid_session_cannot_subscribe(test_client):
    with test_client.websocket_connect("/api/notifications/stream") as socket:
        socket.send_text("not-a-session")
        assert socket.receive()["code"] == 4401
