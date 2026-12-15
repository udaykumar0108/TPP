from fastapi import APIRouter

from app.api.v1.endpoints import auth,admin,college


api_router = APIRouter()

api_router.include_router(
    auth.router,
    prefix="/auth",
    tags=["Authentication"]
)

api_router.include_router(
    admin.router,
    prefix="/admin",
    tags=["Admin Approval"]
)

api_router.include_router(
    college.router,
    prefix="/colleges",
    tags=["Colleges"]
)
