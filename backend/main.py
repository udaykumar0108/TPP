 feature/new-modules-16,18,19,21
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

import models
from database import engine
from routes import (
    student_profile_router,
    training_router,
    training_enrollment_router,
    training_certificate_router,
    mentor_router,
    academic_project_router,
    overseas_router,
)

app = FastAPI(
    title="Training and Placement Portal - Backend",
    description=(
        "Module 18 - Advanced Certification and Training Management, "
        "Module 19 - Career Guidance and Mentorship, "
        "Module 16 - Academic Projects Management, "
        "Module 21 - Overseas Education and Global Opportunities"
    ),

"""Application entry point: CORS setup and registration of feature routers."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.api.routes import (
    admin,
    auth,
    colleges,
    companies,
    connections,
    dashboard,
    events,
    jobs,
    opportunities,
    placement_team,
    students,
    notifications,
    participations,
    navigation,
    interviews,
    live_projects,
    providers,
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
 main
)

app.add_middleware(
    CORSMiddleware,
 feature/new-modules-16,18,19,21

    # Allow the local Vite app to call the API from the browser during development.
 main
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
 feature/new-modules-16,18,19,21
)

models.Base.metadata.create_all(bind=engine)

app.include_router(student_profile_router)
app.include_router(training_router)
app.include_router(training_enrollment_router)
app.include_router(training_certificate_router)
app.include_router(mentor_router)
app.include_router(academic_project_router)
app.include_router(overseas_router)


@app.get("/")
def home():
    return {"message": "Training and Placement Portal Backend is running"}


@app.get("/db-test")
def db_test():
    with engine.connect() as connection:
        result = connection.execute(text("SELECT 1"))
        return {
            "database": "Connected successfully",
            "result": result.scalar(),
        }

    expose_headers=["X-Total-Count", "X-Page", "X-Page-Size"],
)

# Keep each feature's URL handlers in its own module under api/routes.
app.include_router(auth.router)
app.include_router(admin.router)
app.include_router(colleges.router)
app.include_router(companies.router)
app.include_router(companies.hr_company_router)
app.include_router(connections.router)
app.include_router(dashboard.router)
app.include_router(dashboard.hr_dashboard_router)
app.include_router(events.router)
app.include_router(jobs.router)
app.include_router(opportunities.router)
app.include_router(placement_team.router)
app.include_router(students.router)
app.include_router(notifications.router)
app.include_router(participations.router)
app.include_router(navigation.router)
app.include_router(interviews.router)
app.include_router(live_projects.router)
app.include_router(providers.router)
app.include_router(providers.admin_router)


@app.get("/api/health", tags=["health"])
def health_check() -> dict[str, str]:
    """Liveness check only; it does not open a database connection."""
    return {"status": "ok"}
main
