"""Wake connected inboxes after commits without holding database connections open."""
import asyncio
import time
from itertools import count

import jwt
from fastapi import WebSocket, WebSocketDisconnect
from sqlalchemy import event, func
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from app.core.security import decode_access_token
from app.database import SessionLocal
from app.models import Notification, User
from app.services.notification import sync_user_notifications


_versions = count()
_version = next(_versions)


@event.listens_for(Session, "after_flush")
def _changed(session, _context):
    if not session.info.get("inbox_sync"):
        session.info["activity_changed"] = True


@event.listens_for(Session, "after_commit")
def _committed(session):
    global _version
    if session.info.pop("activity_changed", False):
        _version = next(_versions)


@event.listens_for(Session, "after_rollback")
def _rolled_back(session):
    session.info.pop("activity_changed", None)


def _snapshot(user_id, token_version):
    with SessionLocal() as db:
        user = db.get(User, user_id)
        if user is None or not user.is_active or user.token_version != token_version:
            return None
        db.info["inbox_sync"] = True
        sync_user_notifications(db, user)
        db.flush()
        latest, unread = db.query(
            func.max(Notification.id), func.count(Notification.id).filter(Notification.read_at.is_(None))
        ).filter(Notification.recipient_id == user_id).one()
        db.commit()
        return {"latest": latest, "count": unread}


async def stream_notifications(socket: WebSocket):
    await socket.accept()
    try:
        try:
            token = await asyncio.wait_for(socket.receive_text(), timeout=8)
            claims = decode_access_token(token)
            uid, expiry = int(claims["sub"]), int(claims["exp"])
        except (jwt.PyJWTError, ValueError, TypeError, KeyError, asyncio.TimeoutError):
            await socket.close(code=4401)
            return

        previous = None
        observed = -1
        while time.time() < expiry:
            if observed != _version:
                observed = _version
                state = await run_in_threadpool(_snapshot, uid, claims.get("token_version", 0))
                if state is None:
                    break
                if previous != state:
                    await socket.send_json(state)
                    previous = state
            try:
                # The only client message is the initial authentication frame.
                frame = await asyncio.wait_for(socket.receive(), timeout=0.75)
                if frame["type"] == "websocket.disconnect":
                    return
                break
            except asyncio.TimeoutError:
                continue
        await socket.close(code=4401)
    except WebSocketDisconnect:
        return
