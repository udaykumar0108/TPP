from fastapi import Depends, HTTPException, status

from app.dependencies.auth import get_current_user
from app.models.user import User, UserRole


def allow_roles(*allowed_roles: UserRole):

    def role_checker(
        current_user: User = Depends(get_current_user)
    ):

        is_platform_admin_alias = (
            current_user.role == UserRole.ADMIN
            and UserRole.PLATFORM_ADMIN in allowed_roles
        )
        if current_user.role not in allowed_roles and not is_platform_admin_alias:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission"
            )

        return current_user

    return role_checker