"""CRUD routes for events and workshops managed by the placement team."""

from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from backend.api.dependencies import get_db
from backend.models import Event
from backend.schemas import EventCreate, EventRead

router = APIRouter(prefix="/api/events", tags=["events"])


@router.post("", response_model=EventRead, status_code=status.HTTP_201_CREATED)
def create_event(
    event_data: EventCreate, db: Session = Depends(get_db)
) -> Event:
    # The UI sends `type`; the ORM column is named `event_type`.
    values = event_data.model_dump(exclude={"type"})
    values["event_type"] = event_data.type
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
) -> list[Event]:
    events = db.query(Event)
    if status_filter:
        events = events.filter(Event.status == status_filter)
    if upcoming_only:
        events = events.filter(Event.date >= date.today())
    return events.order_by(Event.date, Event.time).all()


@router.get("/{event_id}", response_model=EventRead)
def get_event(event_id: int, db: Session = Depends(get_db)) -> Event:
    event = db.query(Event).filter(Event.id == event_id).first()
    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")
    return event


@router.put("/{event_id}", response_model=EventRead)
def update_event(
    event_id: int, event_data: EventCreate, db: Session = Depends(get_db)
) -> Event:
    event = db.query(Event).filter(Event.id == event_id).first()
    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")

    # Keep the same frontend-to-database field mapping used when creating events.
    values = event_data.model_dump(exclude={"type"})
    values["event_type"] = event_data.type
    for field, value in values.items():
        setattr(event, field, value)
    db.commit()
    db.refresh(event)
    return event


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(event_id: int, db: Session = Depends(get_db)) -> None:
    event = db.query(Event).filter(Event.id == event_id).first()
    if event is None:
        raise HTTPException(status_code=404, detail="Event not found")
    db.delete(event)
    db.commit()
