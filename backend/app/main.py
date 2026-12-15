import asyncio

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi.errors import RateLimitExceeded
from slowapi import _rate_limit_exceeded_handler

from app.api.v1.router import api_router
from app.db.session import SessionLocal
from app.core.initial_admin import create_initial_admin
from app.core.rate_limiter import limiter

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from app.models.platform_setting import PlatformSetting
from app.core.security import decode_access_token


@asynccontextmanager
async def lifespan(app: FastAPI):

from app.config import get_settings
from app.routers import navigation, notifications, opportunities, participations
from app.tasks import send_deadline_reminders


@asynccontextmanager
async def lifespan(_: FastAPI):
    async def reminder_loop():
        while True:
            await asyncio.to_thread(send_deadline_reminders)
            await asyncio.sleep(3600)

    reminder_task = asyncio.create_task(reminder_loop())
    yield
    reminder_task.cancel()
    try:
        await reminder_task
    except asyncio.CancelledError:
        pass


app = FastAPI(
    title="TPP Opportunity Platform API",
    version="1.0.0",
    description="Backend for opportunity registration, notifications, discovery, and role-based navigation.",
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=get_settings().allowed_origins,
    print("Starting TPP Backend...")

    db = SessionLocal()

    try:
        create_initial_admin(db)

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()

    yield

    print("TPP Backend shutting down...")


app = FastAPI(
    title="Training and Placement Platform API",
    description="TPP Authentication and Account Management",
    version="1.0.0",
    lifespan=lifespan
)

# Rate limiter configuration
app.state.limiter = limiter
app.add_exception_handler(
    RateLimitExceeded,
    _rate_limit_exceeded_handler
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["Authorization", "Content-Type"],
)
@app.middleware("http")
async def maintenance_mode_middleware(request: Request, call_next):

    # Always allow health checks and application documentation.
    exempt_paths = [
        "/",
        "/health",
        "/docs",
        "/redoc",
        "/openapi.json"
    ]

    if request.url.path in exempt_paths:
        return await call_next(request)

    # Allow browser preflight requests.
    if request.method == "OPTIONS":
        return await call_next(request)

    db = SessionLocal()

    try:
        platform_settings = db.query(
            PlatformSetting
        ).filter(
            PlatformSetting.id == 1
        ).first()

        if not platform_settings or not platform_settings.maintenance_mode:
            return await call_next(request)

app.include_router(opportunities.router)
app.include_router(participations.router)
app.include_router(notifications.router)
app.include_router(navigation.router)
        # Allow authenticated Platform Admin users.
        authorization = request.headers.get("Authorization", "")

        if authorization.startswith("Bearer "):
            token = authorization.split(" ", 1)[1]

            try:
                payload = decode_access_token(token)

                if payload.get("role") == "PLATFORM_ADMIN":
                    return await call_next(request)

            except Exception:
                pass

        return JSONResponse(
            status_code=503,
            content={
                "maintenance_mode": True,
                "message": (
                    platform_settings.maintenance_message
                    or "The platform is temporarily under maintenance. "
                       "Please try again later."
                )
            }
        )

    finally:
        db.close()

app.include_router(
    api_router,
    prefix="/api/v1"
)


@app.get("/")
def home():
    return {
        "message": "TPP Backend is running"
    }


@app.get("/health")
def health():
    return {"status": "ok"}
    return {
        "status": "healthy"
    }
