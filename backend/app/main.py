from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.endpoints.admin import router as admin_router
from app.api.v1.endpoints.auth import router as auth_v1_router
from app.api.v1.endpoints.college import router as college_options_router
from app.routers.college_profile import router as college_profile_router
from app.routers.connections_management import router as connections_router
from app.routers.dashboard import router as dashboard_router
from app.routers.jobs import router as jobs_router

from app.routers.company import router as company_router
from app.routers.auth import router as auth_router
from app.routers.hr_company import router as hr_company_router
from app.routers.hr_dashboard import router as hr_dashboard_router
from app.routers.hr_applications import router as hr_applications_router
from app.routers.recruiters import router as recruiters_router
from app.routers.tpo_dashboard import router as tpo_dashboard_router
from app.routers.tpo_interviews import router as tpo_interviews_router
from app.routers.internships import router as internships_router
from app.routers.interviews import router as interviews_router
from app.routers.opportunities import router as opportunities_router
from app.routers.participations import router as participations_router
from app.routers.notifications import router as notifications_router
from app.routers.organizations import router as organizations_router
from app.routers.navigation import router as navigation_router
from app.routers.events import router as events_router
from app.routers.live_projects import router as live_projects_router
from app.routers.student_jobs import router as student_jobs_router
from app.routers.student_profile import router as student_profile_router
from app.routers.student_roster import router as student_roster_router
from app.routers.tpo_placements import router as tpo_placements_router
from app.routers.placement_team import router as placement_team_router


app = FastAPI(
    title="TPP Backend API",
    description="Training and Placement Platform Backend",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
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
)

app.include_router(connections_router)
app.include_router(organizations_router)
app.include_router(dashboard_router)
app.include_router(jobs_router)

app.include_router(company_router)
app.include_router(auth_router, prefix="/api")
app.include_router(auth_v1_router, prefix="/api/v1/auth", tags=["Authentication"])
app.include_router(college_options_router, prefix="/api/v1/colleges", tags=["Colleges"])
app.include_router(college_profile_router)
app.include_router(admin_router, prefix="/api/admin", tags=["Admin"])
app.include_router(hr_company_router)
app.include_router(hr_dashboard_router)
app.include_router(hr_applications_router)
app.include_router(recruiters_router)
app.include_router(tpo_dashboard_router)
app.include_router(tpo_interviews_router)
app.include_router(internships_router)
app.include_router(interviews_router)
app.include_router(student_jobs_router)
app.include_router(opportunities_router)
app.include_router(participations_router)
app.include_router(notifications_router)
app.include_router(navigation_router)
app.include_router(events_router)
app.include_router(live_projects_router)
app.include_router(student_profile_router)
app.include_router(student_roster_router)
app.include_router(tpo_placements_router)
app.include_router(placement_team_router)


@app.get("/")
def root():
    return {"message": "TPP Backend API is running"}


@app.get("/health")
def health_check():
    return {"status": "healthy"}