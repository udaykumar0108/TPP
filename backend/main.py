"""Application entry point for the TPP backend."""

import sys
import importlib.util
from contextlib import asynccontextmanager
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BACKEND_DIR.parent

for project_path in (str(PROJECT_ROOT), str(BACKEND_DIR)):
    if project_path not in sys.path:
        sys.path.insert(0, project_path)

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

legacy_models_spec = importlib.util.spec_from_file_location(
    "models",
    BACKEND_DIR / "models.py",
)
models = importlib.util.module_from_spec(legacy_models_spec)
sys.modules["models"] = models
legacy_models_spec.loader.exec_module(models)

from database import engine
from routes import (
    academic_project_router,
    mentor_router,
    overseas_router,
    student_profile_router,
    training_certificate_router,
    training_enrollment_router,
    training_router,
)

from backend.api.routes import (
    admin,
    auth,
    colleges,
    companies,
    connections,
    dashboard,
    events,
    interviews,
    jobs,
    live_projects,
    navigation,
    notifications,
    opportunities,
    participations,
    placement_team,
    providers,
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
    description="Training and Placement Portal backend API",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Total-Count", "X-Page", "X-Page-Size"],
)

models.Base.metadata.create_all(bind=engine)

app.include_router(student_profile_router)
app.include_router(training_router)
app.include_router(training_enrollment_router)
app.include_router(training_certificate_router)
app.include_router(mentor_router)
app.include_router(academic_project_router)
app.include_router(overseas_router)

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


@app.get("/", tags=["health"])
def home():
    return {"message": "Training and Placement Portal Backend is running"}


@app.get("/db-test", tags=["health"])
def db_test():
    with engine.connect() as connection:
        result = connection.execute(text("SELECT 1"))
        return {
            "database": "Connected successfully",
            "result": result.scalar(),
        }


@app.get("/api/health", tags=["health"])
def health_check() -> dict[str, str]:
    return {"status": "ok"}
