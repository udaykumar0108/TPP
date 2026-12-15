from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers.connections import router as connections_router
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
        "http://localhost:5174",
        "http://127.0.0.1:5174",
        "http://localhost:5175",
        "http://127.0.0.1:5175",
        "http://localhost:5176",
        "http://127.0.0.1:5176",
        "http://localhost:5177",
        "http://127.0.0.1:5177",
        "http://localhost:5182",
        "http://127.0.0.1:5182",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(connections_router)
app.include_router(jobs_router)

app.include_router(company_router)
app.include_router(auth_router)
app.include_router(hr_company_router)
app.include_router(hr_dashboard_router)
app.include_router(hr_applications_router)
app.include_router(recruiters_router)
app.include_router(tpo_dashboard_router)
app.include_router(tpo_interviews_router)
app.include_router(internships_router)


@app.get("/")
def root():
    return {"message": "TPP Backend API is running"}


@app.get("/health")
def health_check():
    return {"status": "healthy"}