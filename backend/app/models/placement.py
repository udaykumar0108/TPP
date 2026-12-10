from datetime import datetime

from sqlalchemy import Column, DateTime, ForeignKey, Integer, UniqueConstraint
from sqlalchemy.orm import relationship

from app.database import Base


class Placement(Base):
    __tablename__ = "placements"
    __table_args__ = (
        UniqueConstraint("application_id", name="uq_placements_application"),
    )

    id = Column(Integer, primary_key=True, index=True)
    application_id = Column(Integer, ForeignKey("applications.id"), nullable=False, index=True)
    placed_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    application = relationship("Application", back_populates="placement")
