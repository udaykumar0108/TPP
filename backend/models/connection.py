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


class Connection(Base):
    """Connection request and relationship between a verified company and college."""

    __tablename__ = "connections"
    __table_args__ = (
        CheckConstraint(
            "status IN ('PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED', 'INACTIVE')",
            name="ck_connections_valid_status",
        ),
        Index("ix_connections_company_college", "company_id", "college_id"),
        Index(
            "uq_connections_pending_pair",
            "company_id",
            "college_id",
            unique=True,
            postgresql_where=text("status = 'PENDING'"),
        ),
        Index(
            "uq_connections_accepted_pair",
            "company_id",
            "college_id",
            unique=True,
            postgresql_where=text("status = 'ACCEPTED'"),
        ),
    )

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(
        Integer, ForeignKey("companies.id", ondelete="CASCADE"), nullable=False, index=True
    )
    college_id = Column(
        Integer, ForeignKey("colleges.id", ondelete="CASCADE"), nullable=False, index=True
    )
    initiated_by_user_id = Column(
        Integer, ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    message = Column(Text, nullable=True)
    decision_notes = Column(Text, nullable=True)
    status = Column(
        String(20), nullable=False, default="PENDING", server_default="PENDING", index=True
    )
    requested_at = Column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    decision_by_user_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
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

    company = relationship("Company")
    college = relationship("College")
    initiator = relationship("User", foreign_keys=[initiated_by_user_id])
    decider = relationship("User", foreign_keys=[decision_by_user_id])
