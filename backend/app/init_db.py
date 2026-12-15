
from app.database import Base, engine

# Import all models
from app.models.company import Company
from app.models.user import User
from app.models.recruiter import Recruiter
from app.models.college import College
from app.models.student import Student
from app.models.job import Job
from app.models.application import Application
from app.models.interview import Interview
from app.models.placement import Placement

from app.models.internship import Internship, InternshipApplication

# Create database tables
Base.metadata.create_all(bind=engine)

print("TPP database tables created successfully!")
