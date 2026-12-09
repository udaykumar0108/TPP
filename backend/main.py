"""Application entry point: CORS setup and registration of feature routers."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.api.routes import (
    auth,
    colleges,
    dashboard,
    events,
    jobs,
    placement_team,
    students,
)

app = FastAPI(
    title="Training & Placement Platform API",
    version="1.0.0",
    description="API for placement jobs, events, colleges, students, and teams.",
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

# Keep each feature's URL handlers in its own module under api/routes.
app.include_router(auth.router)
app.include_router(colleges.router)
app.include_router(dashboard.router)
app.include_router(events.router)
app.include_router(jobs.router)
app.include_router(placement_team.router)
app.include_router(students.router)


@app.get("/api/health", tags=["health"])
def health_check() -> dict[str, str]:
    """Liveness check only; it does not open a database connection."""
    return {"status": "ok"}
