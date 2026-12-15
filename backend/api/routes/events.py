"""CRUD routes for events and workshops managed by the placement team."""

from datetime import date, datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from backend.api.dependencies import get_db, require_college_access, require_roles
from backend.models import Event, EventRegistration, Student, User
from backend.api.routes.notifications import create_notification
from backend.schemas import EventCreate, EventRead

router = APIRouter(prefix="/api/events", tags=["events"])


@router.post("", response_model=EventRead, status_code=status.HTTP_201_CREATED)
def create_event(
    event_data: EventCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> Event:
    if user.college_id is None:
        raise HTTPException(status_code=403, detail="TPO account has no assigned college")
    # The UI sends `type`; the ORM column is named `event_type`.
    values = event_data.model_dump(exclude={"type"})
    values["event_type"] = event_data.type
    values["college_id"] = user.college_id
    event = Event(**values)
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


@router.get("", response_model=list[EventRead])
def list_events(
    status_filter: str | None = Query(default=None, alias="status"),
    upcoming_only: bool = False,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO", "Student")),
) -> list[Event]:
    events = db.query(Event)
    if user.role == "TPO":
        events = events.filter(
            or_(Event.college_id.is_(None), Event.college_id == user.college_id)
        )
    else:
        events = events.filter(
            Event.status == "Published",
            or_(Event.college_id.is_(None), Event.college_id == user.college_id),
        )
    if status_filter:
        events = events.filter(Event.status == status_filter)
    if upcoming_only:
        events = events.filter(Event.date >= date.today())
    return events.order_by(Event.date, Event.time).all()


@router.get("/{event_id}", response_model=EventRead)
def get_event(
    event_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO", "Student")),
) -> Event:
    event = db.query(Event).filter(Event.id == event_id).first()
    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")
    if user.role == "TPO" and event.college_id not in {None, user.college_id}:
        raise HTTPException(status_code=404, detail="Event not found")
    if user.role == "Student" and (
        event.status != "Published"
        or event.college_id not in {None, user.college_id}
    ):
        raise HTTPException(status_code=404, detail="Event not found")
    return event


@router.put("/{event_id}", response_model=EventRead)
def update_event(
    event_id: int,
    event_data: EventCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> Event:
    event = db.query(Event).filter(Event.id == event_id).first()
    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")
    require_college_access(user, event.college_id)

    # Keep the same frontend-to-database field mapping used when creating events.
    values = event_data.model_dump(exclude={"type"})
    values["event_type"] = event_data.type
    for field, value in values.items():
        setattr(event, field, value)
    db.commit()
    db.refresh(event)
    return event


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(
    event_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> None:
    event = db.query(Event).filter(Event.id == event_id).first()
    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")
    require_college_access(user, event.college_id)
    db.delete(event)
    db.commit()


@router.post("/{event_id}/publish", response_model=EventRead)
def publish_event(
    event_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> Event:
    event = db.query(Event).filter(Event.id == event_id).first()
    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")
    require_college_access(user, event.college_id)
    if event.registration_deadline is not None and event.registration_deadline < date.today():
        raise HTTPException(status_code=422, detail="Registration deadline cannot be in the past")
    event.status = "Published"
    recipients = (
        db.query(User)
        .join(Student, User.email.ilike(Student.email))
        .join(EventRegistration, EventRegistration.student_id == Student.id)
        .filter(EventRegistration.event_id == event_id)
        .all()
    )
    for recipient in recipients:
        create_notification(
            db,
            recipient_user_id=recipient.id,
            title="Event published",
            message=f"{event.title} is now open for registration.",
            notification_type="event",
            linked_type="event",
            linked_id=event.id,
        )
    db.commit()
    db.refresh(event)
    return event


@router.post("/{event_id}/cancel", response_model=EventRead)
def cancel_event(
    event_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> Event:
    event = db.query(Event).filter(Event.id == event_id).first()
    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")
    require_college_access(user, event.college_id)
    event.status = "Cancelled"
    registrations = (
        db.query(EventRegistration, Student)
        .join(Student, EventRegistration.student_id == Student.id)
        .filter(EventRegistration.event_id == event_id)
        .all()
    )
    for registration, student in registrations:
        recipient = db.query(User).filter(User.email.ilike(student.email), User.role == "Student").first()
        if recipient:
            create_notification(
                db,
                recipient_user_id=recipient.id,
                title="Event cancelled",
                message=f"{event.title} has been cancelled.",
                notification_type="event",
                linked_type="event",
                linked_id=event.id,
            )
    db.commit()
    db.refresh(event)
    return event


@router.post("/{event_id}/register", status_code=status.HTTP_201_CREATED)
def register_event(
    event_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Student")),
) -> dict[str, object]:
    event = db.query(Event).filter(Event.id == event_id, Event.status == "Published").first()
    if event is None:
        raise HTTPException(status_code=404, detail="Published event not found")
    if event.college_id not in {None, user.college_id}:
        raise HTTPException(status_code=403, detail="This event is not available to your college")
    if event.registration_deadline is not None and event.registration_deadline < date.today():
        raise HTTPException(status_code=409, detail="Event registration deadline has passed")
    student = db.query(Student).filter(Student.email.ilike(user.email)).first()
    if student is None:
        raise HTTPException(status_code=404, detail="Student profile not found")
    existing = db.query(EventRegistration).filter(
        EventRegistration.event_id == event_id,
        EventRegistration.student_id == student.id,
    ).first()
    if existing is not None:
        raise HTTPException(status_code=409, detail="You are already registered for this event")
    if event.seat_limit is not None:
        count = db.query(EventRegistration).filter(EventRegistration.event_id == event_id).count()
        if count >= event.seat_limit:
            raise HTTPException(status_code=409, detail="Event seat limit has been reached")
    registration = EventRegistration(event_id=event_id, student_id=student.id)
    db.add(registration)
    create_notification(
        db,
        recipient_user_id=user.id,
        title="Event registration confirmed",
        message=f"You are registered for {event.title}.",
        notification_type="participation",
        linked_type="event",
        linked_id=event.id,
    )
    db.commit()
    db.refresh(registration)
    return {"id": registration.id, "eventId": event_id, "status": registration.status}


@router.get("/{event_id}/participants")
def event_participants(
    event_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> list[dict[str, object]]:
    event = db.query(Event).filter(Event.id == event_id).first()
    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")
    require_college_access(user, event.college_id)
    records = (
        db.query(EventRegistration, Student)
        .join(Student, EventRegistration.student_id == Student.id)
        .filter(EventRegistration.event_id == event_id)
        .all()
    )
    return [
        {
            "registrationId": registration.id,
            "studentId": student.id,
            "studentName": student.full_name,
            "email": student.email,
            "status": registration.status,
            "attended": registration.attended,
            "registeredAt": registration.registered_at,
            "completedAt": registration.completed_at,
        }
        for registration, student in records
    ]


@router.post("/{event_id}/attendance")
def record_event_attendance(
    event_id: int,
    student_ids: list[int],
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> dict[str, object]:
    event = db.query(Event).filter(Event.id == event_id).first()
    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")
    require_college_access(user, event.college_id)
    count = db.query(EventRegistration).filter(
        EventRegistration.event_id == event_id,
        EventRegistration.student_id.in_(student_ids),
    ).update({EventRegistration.attended: True}, synchronize_session=False)
    db.commit()
    return {"updated": count}
