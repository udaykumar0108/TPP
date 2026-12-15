from typing import Annotated

from fastapi import APIRouter, Depends

from app.auth import get_current_user
from app.models import Role, User


router = APIRouter(prefix="/api/navigation", tags=["Module 25 - Navigation"])


@router.get("")
def permitted_navigation(user: Annotated[User, Depends(get_current_user)]):
    common = [
        {"label": "Discover opportunities", "path": "/opportunities"},
        {"label": "Notifications", "path": "/notifications"},
        {"label": "Notification preferences", "path": "/notification-preferences"},
    ]
    if user.role == Role.STUDENT.value:
        items = common + [{"label": "My registrations", "path": "/participations"}]
    elif user.role == Role.ADMIN.value:
        items = common + [{"label": "Participants", "path": "/provider/participants"}]
    elif user.role == Role.PROVIDER.value:
        items = common
        if user.provider_approved:
            items = items + [{"label": "Participants", "path": "/provider/participants"}]
    else:
        items = common
    return {"role": user.role, "items": items}
