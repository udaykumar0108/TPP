from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth import require_roles
from app.database import get_db
from app.models import (
    College,
    CollegeProfileDetails,
    CollegeStatus,
    Company,
    CompanyStatus,
    Connection,
    ConnectionStatus,
    HRProfile,
    Role,
    TPOProfile,
    User,
)


router = APIRouter(prefix="/api/connections", tags=["College-HR connections"])
Db = Annotated[Session, Depends(get_db)]
HRUser = Annotated[User, Depends(require_roles(Role.HR))]
TPOUser = Annotated[User, Depends(require_roles(Role.TPO))]
ConnectionUser = Annotated[User, Depends(require_roles(Role.HR, Role.TPO))]


class ConnectionRequestCreate(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    college_id: int = Field(gt=0)
    message: str | None = Field(default=None, max_length=2000)


class ConnectionDecision(BaseModel):
    message: str | None = Field(default=None, max_length=2000)


def _college_status(college: College) -> str:
    if college.status == CollegeStatus.APPROVED:
        return "Verified"
    if college.status == CollegeStatus.REJECTED:
        return "Rejected"
    return "Pending"


def _tpo_college_id(db: Session, user: User) -> int:
    profile = db.query(TPOProfile).filter_by(user_id=user.id).first()
    if profile is None:
        raise HTTPException(status_code=403, detail="TPO account has no assigned college")
    return profile.college_id


def _hr_company_id(db: Session, user: User) -> int:
    profile = db.query(HRProfile).filter_by(user_id=user.id).first()
    if profile is None:
        raise HTTPException(status_code=403, detail="HR account has no assigned company")
    return profile.company_id


def _connection_for_user(
    db: Session, connection_id: int, user: User
) -> Connection:
    query = db.query(Connection).filter(Connection.id == connection_id)
    if user.role == Role.TPO.value:
        query = query.filter(Connection.college_id == _tpo_college_id(db, user))
    elif user.role == Role.HR.value:
        query = query.filter(Connection.company_id == _hr_company_id(db, user))
    else:
        raise HTTPException(status_code=403, detail="Connection access is not permitted")
    connection = query.first()
    if connection is None:
        raise HTTPException(status_code=404, detail="Connection request not found")
    return connection


def _connection_response(db: Session, connection: Connection) -> dict[str, object]:
    company = db.get(Company, connection.company_id)
    college = db.get(College, connection.college_id)
    initiator = db.get(User, connection.initiated_by_user_id)
    decision_maker = (
        db.get(User, connection.decision_by_user_id)
        if connection.decision_by_user_id is not None
        else None
    )
    details = (
        db.get(CollegeProfileDetails, college.id) if college is not None else None
    )
    hr_profile = (
        db.query(HRProfile).filter_by(company_id=company.id).first()
        if company is not None
        else None
    )
    hr_user = db.get(User, hr_profile.user_id) if hr_profile is not None else None
    return {
        "id": connection.id,
        "companyId": connection.company_id,
        "collegeId": connection.college_id,
        "initiatedByUserId": connection.initiated_by_user_id,
        "initiatedByName": initiator.full_name if initiator else None,
        "decisionByUserId": connection.decision_by_user_id,
        "decisionByName": decision_maker.full_name if decision_maker else None,
        "message": connection.message,
        "decisionNotes": None,
        "status": connection.status.value,
        "requestedAt": connection.requested_at,
        "decidedAt": connection.decided_at,
        "cancelledAt": connection.cancelled_at,
        "createdAt": connection.created_at,
        "updatedAt": connection.updated_at,
        "companyName": company.company_name if company else "Company",
        "companyIndustry": company.industry if company else "",
        "companyHeadquarters": company.headquarters if company else "",
        "companyCountry": company.country if company else "",
        "companyWebsite": company.website if company else "",
        "companyRecruitmentEmail": (
            hr_profile.recruitment_email
            if hr_profile and hr_profile.recruitment_email
            else (hr_user.email if hr_user else "")
        ),
        "companySize": company.company_size if company else None,
        "companyStatus": company.status.value if company else "",
        "collegeName": college.college_name if college else "College",
        "collegeCity": college.city if college else None,
        "collegeState": college.state if college else None,
        "collegeType": college.college_type if college else None,
        "collegeUniversity": college.university_name if college else None,
        "collegeWebsite": college.website if college else None,
        "collegeDepartments": ", ".join(college.departments or []) if college else "",
        "collegeGraduationYears": (
            ", ".join(str(year) for year in (college.graduation_years or []))
            if college
            else ""
        ),
        "collegePlacementContact": details.placement_contact if details else None,
        "collegePlacementEmail": college.placement_office_email if college else None,
        "collegePlacementPhone": college.placement_office_phone if college else None,
        "collegeVerificationStatus": _college_status(college) if college else "",
    }


@router.post("", status_code=status.HTTP_201_CREATED)
def create_connection(
    payload: ConnectionRequestCreate, db: Db, user: HRUser
) -> dict[str, object]:
    company_id = _hr_company_id(db, user)
    company = db.get(Company, company_id)
    if company is None or company.status != CompanyStatus.APPROVED:
        raise HTTPException(status_code=403, detail="Only verified companies may request connections")
    college = db.get(College, payload.college_id)
    if college is None or college.status != CollegeStatus.APPROVED:
        raise HTTPException(status_code=404, detail="Verified college not found")
    existing = (
        db.query(Connection)
        .filter(
            Connection.company_id == company_id,
            Connection.college_id == college.id,
            Connection.status.in_((ConnectionStatus.PENDING, ConnectionStatus.ACCEPTED)),
        )
        .first()
    )
    if existing is not None:
        raise HTTPException(status_code=409, detail="A pending or active connection already exists")
    connection = Connection(
        company_id=company_id,
        college_id=college.id,
        initiated_by_user_id=user.id,
        message=payload.message.strip() if payload.message else None,
        status=ConnectionStatus.PENDING,
    )
    db.add(connection)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Unable to create the connection request") from None
    db.refresh(connection)
    return _connection_response(db, connection)


@router.get("/sent")
def list_sent_connections(
    db: Db,
    user: HRUser,
    connection_status: ConnectionStatus | None = Query(default=None, alias="status"),
    search: str | None = Query(default=None, max_length=150),
) -> list[dict[str, object]]:
    query = db.query(Connection).filter(Connection.company_id == _hr_company_id(db, user))
    if connection_status is not None:
        query = query.filter(Connection.status == connection_status)
    if search:
        term = f"%{search.strip()}%"
        query = query.join(College, Connection.college_id == College.id).filter(
            College.college_name.ilike(term)
        )
    connections = query.order_by(Connection.requested_at.desc(), Connection.id.desc()).all()
    return [_connection_response(db, connection) for connection in connections]


@router.get("/received")
def list_received_connections(
    db: Db,
    user: TPOUser,
    connection_status: ConnectionStatus | None = Query(default=None, alias="status"),
    search: str | None = Query(default=None, max_length=150),
) -> list[dict[str, object]]:
    query = db.query(Connection).filter(Connection.college_id == _tpo_college_id(db, user))
    if connection_status is not None:
        query = query.filter(Connection.status == connection_status)
    if search:
        term = f"%{search.strip()}%"
        query = query.join(Company, Connection.company_id == Company.id).filter(
            Company.company_name.ilike(term)
        )
    connections = query.order_by(Connection.requested_at.desc(), Connection.id.desc()).all()
    return [_connection_response(db, connection) for connection in connections]


@router.get("/{connection_id}")
def get_connection(
    connection_id: int, db: Db, user: ConnectionUser
) -> dict[str, object]:
    return _connection_response(db, _connection_for_user(db, connection_id, user))


def _decide(
    db: Session,
    connection: Connection,
    user: User,
    decision: ConnectionStatus,
) -> dict[str, object]:
    connection.status = decision
    connection.decision_by_user_id = user.id
    connection.decided_at = datetime.now(timezone.utc)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Unable to update connection request") from None
    db.refresh(connection)
    return _connection_response(db, connection)


@router.post("/{connection_id}/accept")
def accept_connection(
    connection_id: int, db: Db, user: TPOUser, payload: ConnectionDecision | None = None
) -> dict[str, object]:
    connection = _connection_for_user(db, connection_id, user)
    if connection.status != ConnectionStatus.PENDING:
        raise HTTPException(status_code=409, detail="Only pending requests can be accepted")
    return _decide(db, connection, user, ConnectionStatus.ACCEPTED)


@router.post("/{connection_id}/reject")
def reject_connection(
    connection_id: int, db: Db, user: TPOUser, payload: ConnectionDecision | None = None
) -> dict[str, object]:
    connection = _connection_for_user(db, connection_id, user)
    if connection.status != ConnectionStatus.PENDING:
        raise HTTPException(status_code=409, detail="Only pending requests can be rejected")
    return _decide(db, connection, user, ConnectionStatus.REJECTED)


@router.post("/{connection_id}/cancel")
def cancel_connection(connection_id: int, db: Db, user: HRUser) -> dict[str, object]:
    connection = _connection_for_user(db, connection_id, user)
    if (
        connection.status != ConnectionStatus.PENDING
        or connection.initiated_by_user_id != user.id
    ):
        raise HTTPException(status_code=409, detail="Only your pending requests can be cancelled")
    connection.status = ConnectionStatus.CANCELLED
    connection.cancelled_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(connection)
    return _connection_response(db, connection)


@router.post("/{connection_id}/deactivate")
def deactivate_connection(connection_id: int, db: Db, user: TPOUser) -> dict[str, object]:
    connection = _connection_for_user(db, connection_id, user)
    if connection.status != ConnectionStatus.ACCEPTED:
        raise HTTPException(status_code=409, detail="Only active connections can be deactivated")
    return _decide(db, connection, user, ConnectionStatus.INACTIVE)
