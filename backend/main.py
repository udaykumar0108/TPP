

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

import models
from database import engine
from routes import (
    router,
    provider_router,
    participation_router,
    student_router,
    interview_router
)


app = FastAPI(
    title="Training and Placement Portal - Backend",
    description="Module 23 - Opportunity Registration and Module 8 - HR Interview Scheduling"
)


# Allow React frontend to communicate with FastAPI
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
"""Application entry point: CORS setup and registration of feature routers."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.api.routes import (
    admin,
    auth,
    colleges,
    companies,
    dashboard,
    events,
    jobs,
    opportunities,
    placement_team,
    students,
)
from backend.security import access_token_expiry_minutes, jwt_secret_key


@asynccontextmanager
async def lifespan(_: FastAPI):
    jwt_secret_key()
    access_token_expiry_minutes()
    yield

app = FastAPI(
    title="Training & Placement Platform API",
    version="1.0.0",
    description=(
        "API for college placement management, scoped job discovery, saved "
        "opportunities, and student application tracking."
    ),
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    # Allow the local Vite app to call the API from the browser during development.
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Create database tables
models.Base.metadata.create_all(bind=engine)


# Register Module 23 routers
app.include_router(router)
app.include_router(provider_router)
app.include_router(participation_router)
app.include_router(student_router)


# Register Module 8 router
app.include_router(interview_router)


@app.get("/")
def home():
    return {
        "message": "Training and Placement Portal Backend is running"
    }


@app.get("/db-test")
def db_test():
    with engine.connect() as connection:
        result = connection.execute(text("SELECT 1"))

        return {
            "database": "Connected successfully",
            "result": result.scalar()
        }
    expose_headers=["X-Total-Count", "X-Page", "X-Page-Size"],
)

# Keep each feature's URL handlers in its own module under api/routes.
app.include_router(auth.router)
app.include_router(admin.router)
app.include_router(colleges.router)
app.include_router(companies.router)
app.include_router(dashboard.router)
app.include_router(events.router)
app.include_router(jobs.router)
app.include_router(opportunities.router)
app.include_router(placement_team.router)
app.include_router(students.router)


@app.get("/api/health", tags=["health"])
def health_check() -> dict[str, str]:
    """Liveness check only; it does not open a database connection."""
    return {"status": "ok"}
