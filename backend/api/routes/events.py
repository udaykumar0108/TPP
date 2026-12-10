"""CRUD routes for events and workshops managed by the placement team."""

from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from backend.api.dependencies import get_db, require_college_access, require_roles
from backend.models import Event, User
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
