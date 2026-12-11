
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers.connections import router as connections_router
from app.routers.jobs import router as jobs_router


app = FastAPI(
    title="TPP Backend API",
    description="Module 4 - College-HR Connections and Module 5 - Job Posting and Job Discovery",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# Frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
    "http://localhost:5175",
    "http://127.0.0.1:5175",
    "http://localhost:5177",
    "http://127.0.0.1:5177",
],
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)

# Module 4 - College-HR Connections
app.include_router(connections_router)

# Module 5 - Job Dashboard
app.include_router(jobs_router)


@app.get("/")
def root():
    return {
        "message": "TPP Backend API is running"
    }
