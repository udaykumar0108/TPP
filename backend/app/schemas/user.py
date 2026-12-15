from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr

from app.models.user import UserRole, AccountStatus


class UserResponse(BaseModel):

    id: int
    full_name: str
    email: EmailStr
    role: UserRole
    account_status: AccountStatus
    email_verified: bool
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)