from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from backend.api.dependencies import get_db, require_roles
from backend.models import Event, EventRegistration, Participation, Student, User
from backend.api.routes.notifications import create_notification


router = APIRouter(tags=["participations"])


def _student_for_user(db: Session, user: User) -> Student:
    student = db.query(Student).filter(Student.email.ilike(user.email)).first()
    if student is None:
        raise HTTPException(status_code=404, detail="Student profile not found")
    return student


@router.get("/api/students/me/participations")
def my_participations(db: Session = Depends(get_db), user: User = Depends(require_roles("Student"))) -> list[dict[str, object]]:
    student = _student_for_user(db, user)
    records = db.query(Participation).filter(Participation.student_id == student.id).order_by(Participation.registered_at.desc()).all()
    return [
        {
            "id": record.id,
            "opportunityType": record.opportunity_type,
            "opportunityId": record.opportunity_id,
            "status": record.status,
            "attended": record.attended,
            "registeredAt": record.registered_at,
            "completedAt": record.completed_at,
            "certificateReference": record.certificate_reference,
        }
        for record in records
    ]


@router.post("/api/opportunities/{opportunity_type}/{opportunity_id}/register")
def register_participation(
    opportunity_type: str,
    opportunity_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("Student")),
) -> dict[str, object]:
    student = _student_for_user(db, user)
    existing = db.query(Participation).filter(
        Participation.student_id == student.id,
        Participation.opportunity_type == opportunity_type,
        Participation.opportunity_id == opportunity_id,
    ).first()
    if existing is not None:
        raise HTTPException(status_code=409, detail="Already registered for this opportunity")
    record = Participation(
        student_id=student.id,
        opportunity_type=opportunity_type,
        opportunity_id=opportunity_id,
        status="Registered",
    )
    db.add(record)
    create_notification(
        db,
        recipient_user_id=user.id,
        title="Participation registered",
        message=f"Your registration for {opportunity_type} #{opportunity_id} was received.",
        notification_type="participation",
        linked_type=opportunity_type,
        linked_id=opportunity_id,
    )
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Already registered for this opportunity") from None
    db.refresh(record)
    return {"id": record.id, "status": record.status, "opportunityType": record.opportunity_type, "opportunityId": record.opportunity_id}


@router.patch("/api/participations/{participation_id}/status")
def update_participation_status(
    participation_id: int,
    status: str,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO", "HR", "PlatformAdmin")),
) -> dict[str, object]:
    record = db.query(Participation).filter(Participation.id == participation_id).first()
    if record is None:
        raise HTTPException(status_code=404, detail="Participation not found")
    allowed = {"Registered", "Under Review", "Approved", "Rejected", "Withdrawn", "Completed"}
    if status not in allowed:
        raise HTTPException(status_code=422, detail="Invalid participation status")
    record.status = status
    student = db.query(Student).filter(Student.id == record.student_id).first()
    recipient = db.query(User).filter(User.email.ilike(student.email), User.role == "Student").first() if student else None
    if recipient:
        create_notification(
            db,
            recipient_user_id=recipient.id,
            title="Participation status updated",
            message=f"Your participation status is now {status}.",
            notification_type="participation",
            linked_type=record.opportunity_type,
            linked_id=record.opportunity_id,
        )
    db.commit()
    return {"id": record.id, "status": record.status}


@router.post("/api/participations/{participation_id}/attendance")
def mark_participation_attendance(
    participation_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO", "HR", "PlatformAdmin")),
) -> dict[str, object]:
    record = db.query(Participation).filter(Participation.id == participation_id).first()
    if record is None:
        raise HTTPException(status_code=404, detail="Participation not found")
    record.attended = True
    db.commit()
    return {"id": record.id, "attended": True}


@router.post("/api/participations/{participation_id}/complete")
def complete_participation(
    participation_id: int,
    certificate_reference: str | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO", "HR", "PlatformAdmin")),
) -> dict[str, object]:
    record = db.query(Participation).filter(Participation.id == participation_id).first()
    if record is None:
        raise HTTPException(status_code=404, detail="Participation not found")
    record.status = "Completed"
    record.completed_at = datetime.now(timezone.utc)
    record.certificate_reference = certificate_reference
    student = db.query(Student).filter(Student.id == record.student_id).first()
    recipient = db.query(User).filter(User.email.ilike(student.email), User.role == "Student").first() if student else None
    if recipient:
        create_notification(
            db,
            recipient_user_id=recipient.id,
            title="Participation completed",
            message="Your participation has been marked complete.",
            notification_type="completion",
            linked_type=record.opportunity_type,
            linked_id=record.opportunity_id,
        )
    db.commit()
    return {"id": record.id, "status": record.status, "completedAt": record.completed_at, "certificateReference": record.certificate_reference}
