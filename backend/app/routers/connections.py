
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.connection import Connection, ConnectionStatus
from app.schemas.connection import ConnectionCreate, ConnectionResponse


router = APIRouter(
    prefix="/api/connections",
    tags=["Module 4 - College-HR Connections"],
)


# 1. Create a connection request
@router.post(
    "",
    response_model=ConnectionResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_connection(
    request: ConnectionCreate,
    db: Session = Depends(get_db),
):
    # Check whether a pending request already exists
    existing_request = db.scalar(
        select(Connection).where(
            Connection.company_id == request.company_id,
            Connection.college_id == request.college_id,
            Connection.status == ConnectionStatus.PENDING,
        )
    )

    if existing_request:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A pending connection request already exists.",
        )

    # Create a new connection request
    new_connection = Connection(
        company_id=request.company_id,
        college_id=request.college_id,
        initiated_by_user_id=request.initiated_by_user_id,
        message=request.message,
        status=ConnectionStatus.PENDING,
    )

    db.add(new_connection)

    try:
        db.commit()
        db.refresh(new_connection)

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A pending connection request already exists.",
        )

    return new_connection


# 2. Get sent connection requests
@router.get(
    "/sent",
    response_model=list[ConnectionResponse],
)
def get_sent_connections(
    company_id: int,
    db: Session = Depends(get_db),
):
    connections = db.scalars(
        select(Connection)
        .where(Connection.company_id == company_id)
        .order_by(Connection.requested_at.desc())
    ).all()

    return connections


# 3. Get received connection requests
@router.get(
    "/received",
    response_model=list[ConnectionResponse],
)
def get_received_connections(
    college_id: int,
    db: Session = Depends(get_db),
):
    connections = db.scalars(
        select(Connection)
        .where(Connection.college_id == college_id)
        .order_by(Connection.requested_at.desc())
    ).all()

    return connections


# 4. Accept a connection request
@router.post(
    "/{connection_id}/accept",
    response_model=ConnectionResponse,
)
def accept_connection(
    connection_id: int,
    college_id: int,
    decision_by_user_id: int,
    db: Session = Depends(get_db),
):
    connection = db.get(Connection, connection_id)

    if not connection:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Connection request not found.",
        )

    if connection.college_id != college_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the target college can accept this request.",
        )

    if connection.status != ConnectionStatus.PENDING:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Only pending requests can be accepted.",
        )

    connection.status = ConnectionStatus.ACCEPTED
    connection.decision_by_user_id = decision_by_user_id
    connection.decided_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(connection)

    return connection


# 5. Reject a connection request
@router.post(
    "/{connection_id}/reject",
    response_model=ConnectionResponse,
)
def reject_connection(
    connection_id: int,
    college_id: int,
    decision_by_user_id: int,
    db: Session = Depends(get_db),
):
    connection = db.get(Connection, connection_id)

    if not connection:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Connection request not found.",
        )

    if connection.college_id != college_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the target college can reject this request.",
        )

    if connection.status != ConnectionStatus.PENDING:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Only pending requests can be rejected.",
        )

    connection.status = ConnectionStatus.REJECTED
    connection.decision_by_user_id = decision_by_user_id
    connection.decided_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(connection)

    return connection


# 6. Cancel a connection request
@router.post(
    "/{connection_id}/cancel",
    response_model=ConnectionResponse,
)
def cancel_connection(
    connection_id: int,
    company_id: int,
    initiated_by_user_id: int,
    db: Session = Depends(get_db),
):
    connection = db.get(Connection, connection_id)

    if not connection:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Connection request not found.",
        )

    if connection.company_id != company_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the initiating company can cancel this request.",
        )

    if connection.initiated_by_user_id != initiated_by_user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the user who initiated this request can cancel it.",
        )

    if connection.status != ConnectionStatus.PENDING:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Only pending requests can be cancelled.",
        )

    connection.status = ConnectionStatus.CANCELLED
    connection.cancelled_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(connection)

    return connection
