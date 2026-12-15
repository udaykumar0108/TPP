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