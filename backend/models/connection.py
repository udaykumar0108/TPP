from datetime import datetime
from enum import Enum

from sqlalchemy import (
    CheckConstraint,
    Column,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    func,
    text,
)
from sqlalchemy.orm import relationship

from backend.database import Base


class ConnectionStatus(str, Enum):
    PENDING = "PENDING"
    ACCEPTED = "ACCEPTED"
    REJECTED = "REJECTED"
    CANCELLED = "CANCELLED"


class Connection(Base):
    __tablename__ = "connections"
    __table_args__ = (
        CheckConstraint(
            "status IN ('PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED')",
            name="ck_connections_status",
        ),
        Index(
            "ix_connections_company_requested_at",
            "company_id",
            "requested_at",
        ),
        Index(
            "ix_connections_college_requested_at",
            "college_id",
            "requested_at",
        ),
        Index(
            "uq_connections_pending_company_college",
            "company_id",
            "college_id",
            unique=True,
            postgresql_where=text("status = 'PENDING'"),
            sqlite_where=text("status = 'PENDING'"),
        ),
    )

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(
        Integer, ForeignKey("companies.id", ondelete="RESTRICT"), nullable=False
    )
    college_id = Column(
        Integer, ForeignKey("colleges.id", ondelete="RESTRICT"), nullable=False
    )
    initiated_by_user_id = Column(
        Integer, ForeignKey("users.id", ondelete="RESTRICT"), nullable=False
    )
    message = Column(Text, nullable=True)
    status = Column(
        String(20),
        nullable=False,
        default=ConnectionStatus.PENDING.value,
        server_default=ConnectionStatus.PENDING.value,
    )
    requested_at = Column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    decision_by_user_id = Column(
        Integer, ForeignKey("users.id", ondelete="RESTRICT"), nullable=True
    )
    decided_at = Column(DateTime(timezone=True), nullable=True)
    cancelled_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    company = relationship("Company", foreign_keys=[company_id], lazy="joined")
    college = relationship("College", foreign_keys=[college_id], lazy="joined")
    initiated_by = relationship("User", foreign_keys=[initiated_by_user_id])
    decision_by = relationship("User", foreign_keys=[decision_by_user_id])
