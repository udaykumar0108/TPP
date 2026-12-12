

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
