
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.connection import ConnectionStatus


# Schema for creating a connection request

class ConnectionCreate(BaseModel):
    company_id: int = Field(gt=0)
    college_id: int = Field(gt=0)
    initiated_by_user_id: int = Field(gt=0)
    message: str | None = Field(default=None, max_length=2000)


# Schema for accepting or rejecting a request
class ConnectionDecision(BaseModel):
    message: str | None = Field(default=None, max_length=2000)


# Schema for connection response
class ConnectionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    company_id: int
    college_id: int
    initiated_by_user_id: int
    message: str | None
    status: ConnectionStatus
    requested_at: datetime
    decision_by_user_id: int | None
    decided_at: datetime | None
    cancelled_at: datetime | None
    created_at: datetime
    updated_at: datetime
