"""Authenticated, organization-scoped college and company connections."""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from backend.api.dependencies import get_db, require_roles
from backend.models import College, Company, Connection, ConnectionStatus, User
from backend.schemas import (
    ConnectionCollegeRead,
    ConnectionCompanyRead,
    ConnectionCreate,
    ConnectionRead,
)

router = APIRouter(prefix="/api/connections", tags=["college-hr connections"])


def _verified_college_for_tpo(db: Session, user: User) -> College:
    if user.college_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This TPO account is not associated with a college.",
        )
    college = db.get(College, user.college_id)
    if college is None or college.organization_verification_status != "Verified":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="College connections are available to verified colleges.",
        )
    return college


def _verified_company_for_hr(db: Session, user: User) -> Company:
    if user.company_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This HR account is not associated with a company.",
        )
    company = db.get(Company, user.company_id)
    if company is None or company.status != "Verified":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="College connections are available to verified companies.",
        )
    return company


def _get_connection(db: Session, connection_id: int) -> Connection:
    connection = (
        db.query(Connection)
        .filter(Connection.id == connection_id)
        .with_for_update()
        .first()
    )
    if connection is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Connection request not found.",
        )
    return connection


@router.get("/companies", response_model=list[ConnectionCompanyRead])
def list_verified_companies(
    search: str | None = Query(default=None, min_length=1, max_length=200),
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> list[Company]:
    _verified_college_for_tpo(db, user)
    query = db.query(Company).filter(Company.status == "Verified")
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Company.company_name.ilike(term),
                Company.industry.ilike(term),
                Company.headquarters.ilike(term),
                Company.country.ilike(term),
            )
        )
    return query.order_by(Company.company_name, Company.id).all()


@router.get("/companies/{company_id}", response_model=ConnectionCompanyRead)
def get_verified_company(
    company_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> Company:
    _verified_college_for_tpo(db, user)
    company = (
        db.query(Company)
        .filter(Company.id == company_id, Company.status == "Verified")
        .first()
    )
    if company is None:
        raise HTTPException(status_code=404, detail="Verified company not found.")
    return company


@router.get("/colleges", response_model=list[ConnectionCollegeRead])
def list_verified_colleges(
    search: str | None = Query(default=None, min_length=1, max_length=200),
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("HR")),
) -> list[College]:
    _verified_company_for_hr(db, user)
    query = db.query(College).filter(
        College.organization_verification_status == "Verified"
    )
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                College.college_name.ilike(term),
                College.university.ilike(term),
                College.city.ilike(term),
                College.state.ilike(term),
                College.departments.ilike(term),
            )
        )
    return query.order_by(College.college_name, College.id).all()


@router.get("/colleges/{college_id}", response_model=ConnectionCollegeRead)
def get_verified_college(
    college_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("HR")),
) -> College:
    _verified_company_for_hr(db, user)
    college = (
        db.query(College)
        .filter(
            College.id == college_id,
            College.organization_verification_status == "Verified",
        )
        .first()
    )
    if college is None:
        raise HTTPException(status_code=404, detail="Verified college not found.")
    return college


@router.post(
    "",
    response_model=ConnectionRead,
    status_code=status.HTTP_201_CREATED,
)
def create_connection_request(
    request: ConnectionCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> Connection:
    college = _verified_college_for_tpo(db, user)
    company = (
        db.query(Company)
        .filter(
            Company.id == request.company_id,
            Company.status == "Verified",
        )
        .first()
    )
    if company is None:
        raise HTTPException(status_code=404, detail="Verified company not found.")

    existing = (
        db.query(Connection.id)
        .filter(
            Connection.company_id == company.id,
            Connection.college_id == college.id,
            Connection.status == ConnectionStatus.PENDING.value,
        )
        .first()
    )
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A pending connection request already exists.",
        )

    connection = Connection(
        company_id=company.id,
        college_id=college.id,
        initiated_by_user_id=user.id,
        message=request.message,
        status=ConnectionStatus.PENDING.value,
    )
    db.add(connection)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        duplicate = (
            db.query(Connection.id)
            .filter(
                Connection.company_id == company.id,
                Connection.college_id == college.id,
                Connection.status == ConnectionStatus.PENDING.value,
            )
            .first()
        )
        if duplicate is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A pending connection request already exists.",
            ) from None
        raise
    db.refresh(connection)
    return connection


@router.get("/sent", response_model=list[ConnectionRead])
def list_sent_requests(
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> list[Connection]:
    college = _verified_college_for_tpo(db, user)
    return (
        db.query(Connection)
        .filter(Connection.college_id == college.id)
        .order_by(Connection.requested_at.desc(), Connection.id.desc())
        .all()
    )


@router.get("/received", response_model=list[ConnectionRead])
def list_received_requests(
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("HR")),
) -> list[Connection]:
    company = _verified_company_for_hr(db, user)
    return (
        db.query(Connection)
        .filter(Connection.company_id == company.id)
        .order_by(Connection.requested_at.desc(), Connection.id.desc())
        .all()
    )


def _decide_request(
    connection_id: int,
    decision: ConnectionStatus,
    db: Session,
    user: User,
) -> Connection:
    company = _verified_company_for_hr(db, user)
    connection = _get_connection(db, connection_id)
    if connection.company_id != company.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You may only decide requests sent to your company.",
        )
    if connection.status != ConnectionStatus.PENDING.value:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Only pending requests can be accepted or rejected.",
        )

    connection.status = decision.value
    connection.decision_by_user_id = user.id
    connection.decided_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(connection)
    return connection


@router.post("/{connection_id}/accept", response_model=ConnectionRead)
def accept_connection_request(
    connection_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("HR")),
) -> Connection:
    return _decide_request(
        connection_id, ConnectionStatus.ACCEPTED, db, user
    )


@router.post("/{connection_id}/reject", response_model=ConnectionRead)
def reject_connection_request(
    connection_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("HR")),
) -> Connection:
    return _decide_request(
        connection_id, ConnectionStatus.REJECTED, db, user
    )


@router.post("/{connection_id}/cancel", response_model=ConnectionRead)
def cancel_connection_request(
    connection_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> Connection:
    college = _verified_college_for_tpo(db, user)
    connection = _get_connection(db, connection_id)
    if connection.college_id != college.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You may only cancel requests sent by your college.",
        )
    if connection.initiated_by_user_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the user who initiated this request can cancel it.",
        )
    if connection.status != ConnectionStatus.PENDING.value:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Only pending requests can be cancelled.",
        )

    connection.status = ConnectionStatus.CANCELLED.value
    connection.cancelled_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(connection)
    return connection
