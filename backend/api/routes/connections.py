"""Module 4: Verified organization directories and College-HR connections."""

from datetime import datetime, timezone

from fastapi import APIRouter, Body, Depends, HTTPException, Query, Response, status
from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from backend.api.dependencies import get_db, require_roles
from backend.api.routes.notifications import create_notification
from backend.models import College, Company, Connection, User
from backend.schemas import (
    ConnectionCreate,
    ConnectionDecision,
    ConnectionRead,
    ConnectionStatus,
    OrganizationCollegeRead,
    OrganizationCompanyRead,
)

router = APIRouter(tags=["college-hr connections"])

_STATUS_PRIORITY = {
    "ACCEPTED": 0,
    "PENDING": 1,
    "INACTIVE": 2,
    "REJECTED": 3,
    "CANCELLED": 4,
}


def _verified_hr_company(user: User, db: Session) -> Company:
    if user.company_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="No company is linked to this HR account",
        )
    company = db.query(Company).filter(Company.id == user.company_id).first()
    if company is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Company not found")
    if company.status != "Verified":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only verified companies can manage college connections",
        )
    return company


def _verified_tpo_college(user: User, db: Session) -> College:
    if user.college_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="No college is linked to this TPO account",
        )
    college = db.query(College).filter(College.id == user.college_id).first()
    if college is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="College not found")
    if college.organization_verification_status != "Verified":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only verified colleges can manage HR connections",
        )
    return college


def _latest_connections_by_college(
    db: Session, company_id: int
) -> dict[int, Connection]:
    records = (
        db.query(Connection)
        .filter(Connection.company_id == company_id)
        .order_by(Connection.requested_at.desc(), Connection.id.desc())
        .all()
    )
    selected: dict[int, Connection] = {}
    for record in records:
        current = selected.get(record.college_id)
        if current is None or (
            _STATUS_PRIORITY.get(record.status, 9)
            < _STATUS_PRIORITY.get(current.status, 9)
        ):
            selected[record.college_id] = record
    return selected


def _latest_connections_by_company(
    db: Session, college_id: int
) -> dict[int, Connection]:
    records = (
        db.query(Connection)
        .filter(Connection.college_id == college_id)
        .order_by(Connection.requested_at.desc(), Connection.id.desc())
        .all()
    )
    selected: dict[int, Connection] = {}
    for record in records:
        current = selected.get(record.company_id)
        if current is None or (
            _STATUS_PRIORITY.get(record.status, 9)
            < _STATUS_PRIORITY.get(current.status, 9)
        ):
            selected[record.company_id] = record
    return selected


def _college_read(
    college: College, connection: Connection | None = None
) -> OrganizationCollegeRead:
    return OrganizationCollegeRead(
        id=college.id,
        college_name=college.college_name,
        college_code=college.college_code,
        institution_email=college.institution_email,
        website=college.website,
        college_type=college.college_type,
        university=college.university,
        address=college.address,
        city=college.city,
        state=college.state,
        departments=college.departments,
        graduation_years=college.graduation_years,
        placement_contact=college.placement_contact,
        placement_email=college.placement_email,
        placement_phone=college.placement_phone,
        organization_verification_status=college.organization_verification_status,
        connection_id=connection.id if connection else None,
        connection_status=connection.status if connection else None,
    )


def _company_read(
    company: Company, connection: Connection | None = None
) -> OrganizationCompanyRead:
    return OrganizationCompanyRead(
        id=company.id,
        company_name=company.company_name,
        website=company.website,
        industry=company.industry,
        recruitment_email=company.recruitment_email,
        company_size=company.company_size,
        headquarters=company.headquarters,
        country=company.country,
        status=company.status,
        connection_id=connection.id if connection else None,
        connection_status=connection.status if connection else None,
    )


def _connection_read(db: Session, connection: Connection) -> ConnectionRead:
    company = connection.company or db.query(Company).filter(Company.id == connection.company_id).first()
    college = connection.college or db.query(College).filter(College.id == connection.college_id).first()
    if company is None or college is None:
        raise HTTPException(status_code=404, detail="Related organization not found")
    initiator = (
        connection.initiator
        or db.query(User).filter(User.id == connection.initiated_by_user_id).first()
    )
    decider = (
        connection.decider
        if connection.decided_at is not None
        else None
    )
    if decider is None and connection.decision_by_user_id is not None:
        decider = db.query(User).filter(User.id == connection.decision_by_user_id).first()
    return ConnectionRead(
        id=connection.id,
        company_id=connection.company_id,
        college_id=connection.college_id,
        initiated_by_user_id=connection.initiated_by_user_id,
        initiated_by_name=initiator.full_name if initiator else None,
        decision_by_user_id=connection.decision_by_user_id,
        decision_by_name=decider.full_name if decider else None,
        message=connection.message,
        decision_notes=connection.decision_notes,
        status=connection.status,
        requested_at=connection.requested_at,
        decided_at=connection.decided_at,
        cancelled_at=connection.cancelled_at,
        created_at=connection.created_at,
        updated_at=connection.updated_at,
        company_name=company.company_name,
        company_industry=company.industry,
        company_headquarters=company.headquarters,
        company_country=company.country,
        company_website=company.website,
        company_recruitment_email=company.recruitment_email,
        company_size=company.company_size,
        company_status=company.status,
        college_name=college.college_name,
        college_city=college.city,
        college_state=college.state,
        college_type=college.college_type,
        college_university=college.university,
        college_website=college.website,
        college_departments=college.departments,
        college_graduation_years=college.graduation_years,
        college_placement_contact=college.placement_contact,
        college_placement_email=college.placement_email,
        college_placement_phone=college.placement_phone,
        college_verification_status=college.organization_verification_status,
    )


def _require_connection_party(connection: Connection, user: User) -> None:
    if user.role == "HR" and user.company_id == connection.company_id:
        return
    if user.role == "TPO" and user.college_id == connection.college_id:
        return
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="You do not have permission to access this connection",
    )


@router.get("/api/organizations/colleges", response_model=list[OrganizationCollegeRead])
def list_verified_colleges(
    response: Response,
    search: str | None = Query(default=None, min_length=1, max_length=200),
    city: str | None = Query(default=None, min_length=1, max_length=100),
    state: str | None = Query(default=None, min_length=1, max_length=100),
    college_type: str | None = Query(default=None, alias="collegeType", min_length=1, max_length=100),
    department: str | None = Query(default=None, min_length=1, max_length=100),
    graduation_year: str | None = Query(default=None, alias="graduationYear", min_length=1, max_length=20),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, alias="pageSize", ge=1, le=100),
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("HR", "TPO", "PlatformAdmin")),
) -> list[OrganizationCollegeRead]:
    query = db.query(College).filter(College.organization_verification_status == "Verified")
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                College.college_name.ilike(term),
                College.college_code.ilike(term),
                College.city.ilike(term),
                College.state.ilike(term),
                College.university.ilike(term),
                College.departments.ilike(term),
            )
        )
    if city:
        query = query.filter(College.city.ilike(f"%{city.strip()}%"))
    if state:
        query = query.filter(College.state.ilike(f"%{state.strip()}%"))
    if college_type:
        query = query.filter(College.college_type.ilike(college_type.strip()))
    if department:
        query = query.filter(College.departments.ilike(f"%{department.strip()}%"))
    if graduation_year:
        query = query.filter(College.graduation_years.ilike(f"%{graduation_year.strip()}%"))

    total = query.count()
    response.headers["X-Total-Count"] = str(total)
    response.headers["X-Page"] = str(page)
    response.headers["X-Page-Size"] = str(page_size)
    colleges = (
        query.order_by(College.college_name.asc(), College.id.asc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    connection_map = (
        _latest_connections_by_college(db, user.company_id)
        if user.role == "HR" and user.company_id is not None
        else {}
    )
    return [_college_read(college, connection_map.get(college.id)) for college in colleges]


@router.get("/api/organizations/colleges/{college_id}", response_model=OrganizationCollegeRead)
def get_verified_college(
    college_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("HR", "TPO", "PlatformAdmin")),
) -> OrganizationCollegeRead:
    college = db.query(College).filter(College.id == college_id).first()
    if college is None:
        raise HTTPException(status_code=404, detail="College not found")
    can_view_unverified = user.role == "PlatformAdmin" or (
        user.role == "TPO" and user.college_id == college.id
    )
    if college.organization_verification_status != "Verified" and not can_view_unverified:
        raise HTTPException(status_code=404, detail="Verified college not found")
    connection = None
    if user.role == "HR" and user.company_id is not None:
        connection = _latest_connections_by_college(db, user.company_id).get(college.id)
    return _college_read(college, connection)


@router.get("/api/organizations/companies", response_model=list[OrganizationCompanyRead])
def list_verified_companies(
    response: Response,
    search: str | None = Query(default=None, min_length=1, max_length=200),
    industry: str | None = Query(default=None, min_length=1, max_length=150),
    country: str | None = Query(default=None, min_length=1, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, alias="pageSize", ge=1, le=100),
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO", "HR", "PlatformAdmin")),
) -> list[OrganizationCompanyRead]:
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
    if industry:
        query = query.filter(Company.industry.ilike(f"%{industry.strip()}%"))
    if country:
        query = query.filter(Company.country.ilike(f"%{country.strip()}%"))

    total = query.count()
    response.headers["X-Total-Count"] = str(total)
    response.headers["X-Page"] = str(page)
    response.headers["X-Page-Size"] = str(page_size)
    companies = (
        query.order_by(Company.company_name.asc(), Company.id.asc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    connection_map = (
        _latest_connections_by_company(db, user.college_id)
        if user.role == "TPO" and user.college_id is not None
        else {}
    )
    return [_company_read(company, connection_map.get(company.id)) for company in companies]


@router.get("/api/organizations/companies/{company_id}", response_model=OrganizationCompanyRead)
def get_verified_company(
    company_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO", "HR", "PlatformAdmin")),
) -> OrganizationCompanyRead:
    company = db.query(Company).filter(Company.id == company_id).first()
    if company is None:
        raise HTTPException(status_code=404, detail="Company not found")
    can_view_unverified = user.role == "PlatformAdmin" or (
        user.role == "HR" and user.company_id == company.id
    )
    if company.status != "Verified" and not can_view_unverified:
        raise HTTPException(status_code=404, detail="Verified company not found")
    connection = None
    if user.role == "TPO" and user.college_id is not None:
        connection = _latest_connections_by_company(db, user.college_id).get(company.id)
    return _company_read(company, connection)


@router.post(
    "/api/connections",
    response_model=ConnectionRead,
    status_code=status.HTTP_201_CREATED,
)
def create_connection(
    payload: ConnectionCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("HR")),
) -> ConnectionRead:
    company = _verified_hr_company(user, db)
    college = db.query(College).filter(College.id == payload.college_id).first()
    if college is None:
        raise HTTPException(status_code=404, detail="Target college not found")
    if college.organization_verification_status != "Verified":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Connection requests can only be sent to verified colleges",
        )

    existing_active = (
        db.query(Connection)
        .filter(
            Connection.company_id == company.id,
            Connection.college_id == college.id,
            Connection.status.in_(("PENDING", "ACCEPTED")),
        )
        .first()
    )
    if existing_active is not None:
        detail = (
            "Your company is already connected with this college."
            if existing_active.status == "ACCEPTED"
            else "A pending connection request already exists for this college."
        )
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=detail)

    connection = Connection(
        company_id=company.id,
        college_id=college.id,
        initiated_by_user_id=user.id,
        message=payload.message,
        status="PENDING",
    )
    db.add(connection)
    try:
        db.flush()
        tpo_users = (
            db.query(User)
            .filter(
                User.college_id == college.id,
                User.role == "TPO",
                User.is_active.is_(True),
            )
            .all()
        )
        for tpo in tpo_users:
            create_notification(
                db,
                recipient_user_id=tpo.id,
                title="New HR connection request",
                message=f"{company.company_name} sent a connection request to {college.college_name}.",
                notification_type="connection",
                linked_type="connection",
                linked_id=connection.id,
            )
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A pending or active connection already exists for this college.",
        ) from None
    db.refresh(connection)
    return _connection_read(db, connection)


@router.get("/api/connections/sent", response_model=list[ConnectionRead])
def list_sent_connections(
    status_filter: ConnectionStatus | None = Query(default=None, alias="status"),
    search: str | None = Query(default=None, min_length=1, max_length=200),
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("HR")),
) -> list[ConnectionRead]:
    company = _verified_hr_company(user, db)
    query = (
        db.query(Connection)
        .join(College, Connection.college_id == College.id)
        .filter(Connection.company_id == company.id)
    )
    if status_filter is not None:
        query = query.filter(Connection.status == status_filter)
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                College.college_name.ilike(term),
                College.city.ilike(term),
                College.state.ilike(term),
                College.university.ilike(term),
            )
        )
    records = query.order_by(Connection.requested_at.desc(), Connection.id.desc()).all()
    return [_connection_read(db, record) for record in records]


@router.get("/api/connections/received", response_model=list[ConnectionRead])
def list_received_connections(
    status_filter: ConnectionStatus | None = Query(default=None, alias="status"),
    search: str | None = Query(default=None, min_length=1, max_length=200),
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> list[ConnectionRead]:
    college = _verified_tpo_college(user, db)
    query = (
        db.query(Connection)
        .join(Company, Connection.company_id == Company.id)
        .filter(Connection.college_id == college.id)
    )
    if status_filter is not None:
        query = query.filter(Connection.status == status_filter)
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
    records = query.order_by(Connection.requested_at.desc(), Connection.id.desc()).all()
    return [_connection_read(db, record) for record in records]


@router.get("/api/connections/{connection_id}", response_model=ConnectionRead)
def get_connection_detail(
    connection_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("HR", "TPO")),
) -> ConnectionRead:
    connection = db.query(Connection).filter(Connection.id == connection_id).first()
    if connection is None:
        raise HTTPException(status_code=404, detail="Connection request not found")
    _require_connection_party(connection, user)
    return _connection_read(db, connection)


@router.post("/api/connections/{connection_id}/accept", response_model=ConnectionRead)
def accept_connection(
    connection_id: int,
    payload: ConnectionDecision | None = Body(default=None),
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> ConnectionRead:
    college = _verified_tpo_college(user, db)
    connection = (
        db.query(Connection)
        .filter(Connection.id == connection_id)
        .with_for_update()
        .first()
    )
    if connection is None:
        raise HTTPException(status_code=404, detail="Connection request not found")
    if connection.college_id != college.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the target college can accept this request",
        )
    if connection.status != "PENDING":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Only pending requests can be accepted",
        )
    duplicate_accepted = (
        db.query(Connection.id)
        .filter(
            Connection.id != connection.id,
            Connection.company_id == connection.company_id,
            Connection.college_id == connection.college_id,
            Connection.status == "ACCEPTED",
        )
        .first()
    )
    if duplicate_accepted is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An active connection already exists between these organizations",
        )

    connection.status = "ACCEPTED"
    connection.decision_by_user_id = user.id
    connection.decided_at = datetime.now(timezone.utc)
    if payload and payload.message:
        connection.decision_notes = payload.message
    create_notification(
        db,
        recipient_user_id=connection.initiated_by_user_id,
        title="Connection request accepted",
        message=f"{college.college_name} accepted your connection request.",
        notification_type="connection",
        linked_type="connection",
        linked_id=connection.id,
    )
    db.commit()
    db.refresh(connection)
    return _connection_read(db, connection)


@router.post("/api/connections/{connection_id}/reject", response_model=ConnectionRead)
def reject_connection(
    connection_id: int,
    payload: ConnectionDecision | None = Body(default=None),
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("TPO")),
) -> ConnectionRead:
    college = _verified_tpo_college(user, db)
    connection = (
        db.query(Connection)
        .filter(Connection.id == connection_id)
        .with_for_update()
        .first()
    )
    if connection is None:
        raise HTTPException(status_code=404, detail="Connection request not found")
    if connection.college_id != college.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the target college can reject this request",
        )
    if connection.status != "PENDING":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Only pending requests can be rejected",
        )

    connection.status = "REJECTED"
    connection.decision_by_user_id = user.id
    connection.decided_at = datetime.now(timezone.utc)
    if payload and payload.message:
        connection.decision_notes = payload.message
    create_notification(
        db,
        recipient_user_id=connection.initiated_by_user_id,
        title="Connection request rejected",
        message=f"{college.college_name} declined your connection request.",
        notification_type="connection",
        linked_type="connection",
        linked_id=connection.id,
    )
    db.commit()
    db.refresh(connection)
    return _connection_read(db, connection)


@router.post("/api/connections/{connection_id}/cancel", response_model=ConnectionRead)
def cancel_connection(
    connection_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("HR")),
) -> ConnectionRead:
    company = _verified_hr_company(user, db)
    connection = (
        db.query(Connection)
        .filter(Connection.id == connection_id)
        .with_for_update()
        .first()
    )
    if connection is None:
        raise HTTPException(status_code=404, detail="Connection request not found")
    if connection.company_id != company.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the initiating company can cancel this request",
        )
    if connection.status != "PENDING":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Only pending requests can be cancelled",
        )

    connection.status = "CANCELLED"
    connection.cancelled_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(connection)
    return _connection_read(db, connection)


@router.post("/api/connections/{connection_id}/deactivate", response_model=ConnectionRead)
def deactivate_connection(
    connection_id: int,
    payload: ConnectionDecision | None = Body(default=None),
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("HR", "TPO")),
) -> ConnectionRead:
    if user.role == "HR":
        _verified_hr_company(user, db)
    else:
        _verified_tpo_college(user, db)
    connection = (
        db.query(Connection)
        .filter(Connection.id == connection_id)
        .with_for_update()
        .first()
    )
    if connection is None:
        raise HTTPException(status_code=404, detail="Connection request not found")
    _require_connection_party(connection, user)
    if connection.status != "ACCEPTED":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Only accepted connections can be marked inactive",
        )

    connection.status = "INACTIVE"
    connection.decision_by_user_id = user.id
    connection.decided_at = datetime.now(timezone.utc)
    if payload and payload.message:
        connection.decision_notes = payload.message
    db.commit()
    db.refresh(connection)
    return _connection_read(db, connection)
