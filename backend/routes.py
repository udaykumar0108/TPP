

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from sqlalchemy import func
from datetime import date, datetime, timezone
from urllib.parse import urlparse
from typing import Optional
import re

import models
import schemas
from database import SessionLocal


# =====================================================
# ROUTERS
# =====================================================

# MODULE 23 ROUTERS

router = APIRouter(
    prefix="/api/opportunities",
    tags=["Opportunities"]
)

provider_router = APIRouter(
    prefix="/api/providers",
    tags=["Providers"]
)

participation_router = APIRouter(
    prefix="/api/participations",
    tags=["Participations"]
)

student_router = APIRouter(
    prefix="/api/students",
    tags=["Students"]
)


# MODULE 8 ROUTER

interview_router = APIRouter(
    prefix="/api/interviews",
    tags=["HR Interview Scheduling"]
)


# =====================================================
# DATABASE CONNECTION
# =====================================================

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# =====================================================
# MODULE 23 - ELIGIBILITY CHECK HELPER
# =====================================================

def check_student_eligibility(student, opportunity):

    if opportunity.eligible_courses:
        allowed_courses = [
            course.strip().lower()
            for course in opportunity.eligible_courses.split(",")
        ]

        if student.course.strip().lower() not in allowed_courses:
            raise HTTPException(
                status_code=400,
                detail="You are not eligible: Your course does not match"
            )

    if opportunity.eligible_branches:
        allowed_branches = [
            branch.strip().lower()
            for branch in opportunity.eligible_branches.split(",")
        ]

        if student.branch.strip().lower() not in allowed_branches:
            raise HTTPException(
                status_code=400,
                detail="You are not eligible: Your branch does not match"
            )

    if opportunity.minimum_year is not None:
        if student.year_of_study < opportunity.minimum_year:
            raise HTTPException(
                status_code=400,
                detail="You are not eligible: Minimum year requirement not met"
            )

    if opportunity.minimum_cgpa is not None:
        if student.cgpa < opportunity.minimum_cgpa:
            raise HTTPException(
                status_code=400,
                detail="You are not eligible: Minimum CGPA requirement not met"
            )


# =====================================================
# MODULE 23 - OPPORTUNITY APIs
# =====================================================

# 1. CREATE OPPORTUNITY

@router.post("/", response_model=schemas.OpportunityResponse)
def create_opportunity(
    opportunity: schemas.OpportunityCreate,
    db: Session = Depends(get_db)
):
    if opportunity.deadline < date.today():
        raise HTTPException(
            status_code=400,
            detail="Deadline cannot be in the past"
        )

    new_opportunity = models.Opportunity(
        **opportunity.model_dump()
    )

    db.add(new_opportunity)
    db.commit()
    db.refresh(new_opportunity)

    return new_opportunity


# 2. GET ALL OPPORTUNITIES

@router.get("/", response_model=list[schemas.OpportunityResponse])
def get_opportunities(db: Session = Depends(get_db)):
    return db.query(models.Opportunity).all()


# 3. GET STUDENT PARTICIPATIONS - OLD PATH

@router.get(
    "/students/me/participations",
    response_model=list[schemas.ParticipationResponse]
)
def get_student_participations(
    student_id: int,
    db: Session = Depends(get_db)
):
    return db.query(models.Participation).filter(
        models.Participation.student_id == student_id
    ).all()


# 4. GET ONE OPPORTUNITY

@router.get("/{opportunity_id}", response_model=schemas.OpportunityResponse)
def get_opportunity(
    opportunity_id: int,
    db: Session = Depends(get_db)
):
    opportunity = db.query(models.Opportunity).filter(
        models.Opportunity.id == opportunity_id
    ).first()

    if not opportunity:
        raise HTTPException(
            status_code=404,
            detail="Opportunity not found"
        )

    return opportunity


# 5. UPDATE OPPORTUNITY

@router.put("/{opportunity_id}", response_model=schemas.OpportunityResponse)
def update_opportunity(
    opportunity_id: int,
    updated_data: schemas.OpportunityCreate,
    db: Session = Depends(get_db)
):
    opportunity = db.query(models.Opportunity).filter(
        models.Opportunity.id == opportunity_id
    ).first()

    if not opportunity:
        raise HTTPException(
            status_code=404,
            detail="Opportunity not found"
        )

    if updated_data.deadline < date.today():
        raise HTTPException(
            status_code=400,
            detail="Deadline cannot be in the past"
        )

    for key, value in updated_data.model_dump().items():
        setattr(opportunity, key, value)

    db.commit()
    db.refresh(opportunity)

    return opportunity


# 6. DELETE OPPORTUNITY

@router.delete("/{opportunity_id}")
def delete_opportunity(
    opportunity_id: int,
    db: Session = Depends(get_db)
):
    opportunity = db.query(models.Opportunity).filter(
        models.Opportunity.id == opportunity_id
    ).first()

    if not opportunity:
        raise HTTPException(
            status_code=404,
            detail="Opportunity not found"
        )

    existing_participations = db.query(models.Participation).filter(
        models.Participation.opportunity_type == opportunity.type,
        models.Participation.opportunity_id == opportunity_id
    ).first()

    if existing_participations:
        raise HTTPException(
            status_code=400,
            detail="Cannot delete an opportunity with registered participants"
        )

    db.delete(opportunity)
    db.commit()

    return {
        "message": "Opportunity deleted successfully"
    }


# 7. STUDENT REGISTRATION

@router.post(
    "/{opportunity_type}/{opportunity_id}/register",
    response_model=schemas.ParticipationResponse
)
def register_for_opportunity(
    opportunity_type: str,
    opportunity_id: int,
    student_id: int,
    db: Session = Depends(get_db)
):
    opportunity = db.query(models.Opportunity).filter(
        models.Opportunity.id == opportunity_id,
        models.Opportunity.type.ilike(opportunity_type)
    ).first()

    if not opportunity:
        raise HTTPException(
            status_code=404,
            detail="Opportunity not found"
        )

    if not opportunity.registration_open:
        raise HTTPException(
            status_code=400,
            detail="Registration is closed"
        )

    if opportunity.deadline < date.today():
        raise HTTPException(
            status_code=400,
            detail="Registration deadline has passed"
        )

    student = db.query(models.StudentProfile).filter(
        models.StudentProfile.student_id == student_id
    ).first()

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student profile not found. Please create your profile first."
        )

    check_student_eligibility(student, opportunity)

    existing = db.query(models.Participation).filter(
        models.Participation.student_id == student_id,
        models.Participation.opportunity_type == opportunity.type,
        models.Participation.opportunity_id == opportunity_id
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="You have already registered for this opportunity"
        )

    new_participation = models.Participation(
        student_id=student_id,
        provider_id=opportunity.provider_id,
        opportunity_type=opportunity.type,
        opportunity_id=opportunity_id
    )

    db.add(new_participation)

    try:
        db.commit()
        db.refresh(new_participation)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="You have already registered for this opportunity"
        )

    return new_participation


# =====================================================
# MODULE 23 - PROVIDER APIs
# =====================================================

# 8. GET PROVIDER PARTICIPANTS

@provider_router.get(
    "/me/participants",
    response_model=list[schemas.ParticipationResponse]
)
def get_provider_participants(
    provider_id: int,
    db: Session = Depends(get_db)
):
    return db.query(models.Participation).filter(
        models.Participation.provider_id == provider_id
    ).all()


# =====================================================
# MODULE 23 - PARTICIPATION APIs
# =====================================================

# 9. APPROVE OR REJECT PARTICIPATION

@participation_router.patch(
    "/{participation_id}/status",
    response_model=schemas.ParticipationResponse
)
def update_participation_status(
    participation_id: int,
    provider_id: int,
    updated_data: schemas.ParticipationStatusUpdate,
    db: Session = Depends(get_db)
):
    participation = db.query(models.Participation).filter(
        models.Participation.id == participation_id,
        models.Participation.provider_id == provider_id
    ).first()

    if not participation:
        raise HTTPException(
            status_code=404,
            detail="Participation not found for this provider"
        )

    if participation.status != "Pending":
        raise HTTPException(
            status_code=400,
            detail="This participation has already been reviewed"
        )

    participation.status = updated_data.status
    participation.reviewed_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(participation)

    return participation


# 10. MARK ATTENDANCE

@participation_router.post(
    "/{participation_id}/attendance",
    response_model=schemas.ParticipationResponse
)
def mark_attendance(
    participation_id: int,
    provider_id: int,
    updated_data: schemas.AttendanceUpdate,
    db: Session = Depends(get_db)
):
    participation = db.query(models.Participation).filter(
        models.Participation.id == participation_id,
        models.Participation.provider_id == provider_id
    ).first()

    if not participation:
        raise HTTPException(
            status_code=404,
            detail="Participation not found for this provider"
        )

    if participation.status != "Approved":
        raise HTTPException(
            status_code=400,
            detail="Attendance can only be marked for approved participants"
        )

    participation.attendance_status = updated_data.attendance_status

    db.commit()
    db.refresh(participation)

    return participation


# 11. COMPLETE PARTICIPATION

@participation_router.post(
    "/{participation_id}/complete",
    response_model=schemas.ParticipationResponse
)
def complete_participation(
    participation_id: int,
    provider_id: int,
    updated_data: schemas.ParticipationComplete,
    db: Session = Depends(get_db)
):
    participation = db.query(models.Participation).filter(
        models.Participation.id == participation_id,
        models.Participation.provider_id == provider_id
    ).first()

    if not participation:
        raise HTTPException(
            status_code=404,
            detail="Participation not found for this provider"
        )

    if participation.status != "Approved":
        raise HTTPException(
            status_code=400,
            detail="Only approved participants can be completed"
        )

    if participation.is_completed:
        raise HTTPException(
            status_code=400,
            detail="Participation is already completed"
        )

    participation.progress = updated_data.progress
    participation.certificate_reference = updated_data.certificate_reference
    participation.notes = updated_data.notes

    if updated_data.progress == 100:
        participation.is_completed = True

    db.commit()
    db.refresh(participation)

    return participation


# =====================================================
# MODULE 23 - STUDENT APIs
# =====================================================

# 12. GET STUDENT PARTICIPATIONS - SUGGESTED API PATH

@student_router.get(
    "/me/participations",
    response_model=list[schemas.ParticipationResponse]
)
def get_student_my_participations(
    student_id: int,
    db: Session = Depends(get_db)
):
    return db.query(models.Participation).filter(
        models.Participation.student_id == student_id
    ).all()


# 13. CREATE STUDENT PROFILE

@student_router.post(
    "/profile",
    response_model=schemas.StudentProfileResponse
)
def create_student_profile(
    profile: schemas.StudentProfileCreate,
    db: Session = Depends(get_db)
):
    existing_profile = db.query(models.StudentProfile).filter(
        models.StudentProfile.student_id == profile.student_id
    ).first()

    if existing_profile:
        raise HTTPException(
            status_code=409,
            detail="Student profile already exists"
        )

    new_profile = models.StudentProfile(
        **profile.model_dump()
    )

    db.add(new_profile)
    db.commit()
    db.refresh(new_profile)

    return new_profile


# 14. GET STUDENT PROFILE

@student_router.get(
    "/profile",
    response_model=schemas.StudentProfileResponse
)
def get_student_profile(
    student_id: int,
    db: Session = Depends(get_db)
):
    profile = db.query(models.StudentProfile).filter(
        models.StudentProfile.student_id == student_id
    ).first()

    if not profile:
        raise HTTPException(
            status_code=404,
            detail="Student profile not found"
        )

    return profile


# =====================================================
# MODULE 8 - HR INTERVIEW SCHEDULING
# =====================================================

# VALIDATE INTERVIEW DETAILS

def validate_interview(data):

    if data.end_time <= data.start_time:
        raise HTTPException(
            status_code=400,
            detail="End time must be later than start time"
        )

    interview_datetime = datetime.combine(
        data.date,
        data.start_time
    )

    if interview_datetime <= datetime.now():
        raise HTTPException(
            status_code=400,
            detail="Interview date and time must be in the future"
        )

    if data.mode == "Online":
        if not data.meeting_info:
            raise HTTPException(
                status_code=400,
                detail="Meeting link is required for online interviews"
            )

        parsed_url = urlparse(data.meeting_info)

        if parsed_url.scheme not in ["http", "https"] or not parsed_url.netloc:
            raise HTTPException(
                status_code=400,
                detail="Enter a valid HTTP or HTTPS meeting link"
            )

    if data.mode == "Phone":
        if not data.meeting_info or not re.fullmatch(
            r"[0-9+\-\s()]{7,20}",
            data.meeting_info
        ):
            raise HTTPException(
                status_code=400,
                detail="Enter a valid phone number"
            )

    if data.mode == "Offline" and not data.meeting_info:
        raise HTTPException(
            status_code=400,
            detail="Interview location is required"
        )


# CHECK INTERVIEW TIME CONFLICTS

def check_interview_conflict(db, data, exclude_id=None):

    existing_interviews = db.query(models.Interview).filter(
        models.Interview.date == data.date,
        func.lower(func.trim(models.Interview.status)) != "cancelled"
    )

    if exclude_id is not None:
        existing_interviews = existing_interviews.filter(
            models.Interview.id != exclude_id
        )

    for interview in existing_interviews.all():

        overlaps = (
            data.start_time < interview.end_time
            and data.end_time > interview.start_time
        )

        if not overlaps:
            continue

        same_candidate = (
            interview.candidate.strip().lower()
            == data.candidate.strip().lower()
        )

        same_interviewer = (
            data.interviewer
            and interview.interviewer
            and interview.interviewer.strip().lower()
            == data.interviewer.strip().lower()
        )

        if same_candidate or same_interviewer:
            raise HTTPException(
                status_code=409,
                detail="Interview conflict: candidate or interviewer already has an interview at this time"
            )


# 1. CREATE INTERVIEW

@interview_router.post(
    "/",
    response_model=schemas.InterviewResponse
)
def create_interview(
    interview: schemas.InterviewCreate,
    db: Session = Depends(get_db)
):
    validate_interview(interview)
    check_interview_conflict(db, interview)

    new_interview = models.Interview(
        **interview.model_dump()
    )

    db.add(new_interview)
    db.commit()
    db.refresh(new_interview)

    return new_interview


# 2. GET ALL INTERVIEWS

@interview_router.get(
    "/",
    response_model=list[schemas.InterviewResponse]
)
def get_interviews(
    search: Optional[str] = None,
    status: Optional[str] = None,
    cohort: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(models.Interview)

    if search:
        search_value = f"%{search}%"

        query = query.filter(
            models.Interview.candidate.ilike(search_value)
            | models.Interview.job_role.ilike(search_value)
        )

    if status:
        query = query.filter(
            models.Interview.status == status
        )

    if cohort:
        query = query.filter(
            models.Interview.cohort == cohort
        )

    return query.order_by(
        models.Interview.date,
        models.Interview.start_time
    ).all()


# 3. GET ONE INTERVIEW

@interview_router.get(
    "/{interview_id}",
    response_model=schemas.InterviewResponse
)
def get_interview(
    interview_id: int,
    db: Session = Depends(get_db)
):
    interview = db.query(models.Interview).filter(
        models.Interview.id == interview_id
    ).first()

    if not interview:
        raise HTTPException(
            status_code=404,
            detail="Interview not found"
        )

    return interview


# 4. RESCHEDULE / UPDATE INTERVIEW
# Both PUT and PATCH are supported.

@interview_router.put(
    "/{interview_id}",
    response_model=schemas.InterviewResponse
)
@interview_router.patch(
    "/{interview_id}",
    response_model=schemas.InterviewResponse
)
def update_interview(
    interview_id: int,
    updated_data: schemas.InterviewUpdate,
    db: Session = Depends(get_db)
):
    interview = db.query(models.Interview).filter(
        models.Interview.id == interview_id
    ).first()

    if not interview:
        raise HTTPException(
            status_code=404,
            detail="Interview not found"
        )

    if interview.status == "Cancelled":
        raise HTTPException(
            status_code=400,
            detail="Cancelled interviews cannot be rescheduled"
        )

    validate_interview(updated_data)

    check_interview_conflict(
        db,
        updated_data,
        exclude_id=interview_id
    )

    for key, value in updated_data.model_dump().items():
        setattr(interview, key, value)

    interview.status = "Scheduled"

    db.commit()
    db.refresh(interview)

    return interview


# 5. CANCEL OR COMPLETE INTERVIEW - EXISTING PATCH API

@interview_router.patch(
    "/{interview_id}/status",
    response_model=schemas.InterviewResponse
)
def update_interview_status(
    interview_id: int,
    updated_data: schemas.InterviewStatusUpdate,
    db: Session = Depends(get_db)
):
    interview = db.query(models.Interview).filter(
        models.Interview.id == interview_id
    ).first()

    if not interview:
        raise HTTPException(
            status_code=404,
            detail="Interview not found"
        )

    if interview.status == "Cancelled":
        raise HTTPException(
            status_code=400,
            detail="Cancelled interview status cannot be changed"
        )

    if interview.status == "Completed":
        raise HTTPException(
            status_code=400,
            detail="Completed interview status cannot be changed"
        )

    interview.status = updated_data.status

    db.commit()
    db.refresh(interview)

    return interview


# 6. CANCEL INTERVIEW - OFFICIAL API

@interview_router.post(
    "/{interview_id}/cancel",
    response_model=schemas.InterviewResponse
)
def cancel_interview(
    interview_id: int,
    db: Session = Depends(get_db)
):
    interview = db.query(models.Interview).filter(
        models.Interview.id == interview_id
    ).first()

    if not interview:
        raise HTTPException(
            status_code=404,
            detail="Interview not found"
        )

    if interview.status == "Completed":
        raise HTTPException(
            status_code=400,
            detail="Completed interview cannot be cancelled"
        )

    if interview.status == "Cancelled":
        raise HTTPException(
            status_code=400,
            detail="Interview is already cancelled"
        )

    interview.status = "Cancelled"

    db.commit()
    db.refresh(interview)

    return interview


# 7. COMPLETE INTERVIEW - OFFICIAL API

@interview_router.post(
    "/{interview_id}/complete",
    response_model=schemas.InterviewResponse
)
def complete_interview(
    interview_id: int,
    db: Session = Depends(get_db)
):
    interview = db.query(models.Interview).filter(
        models.Interview.id == interview_id
    ).first()

    if not interview:
        raise HTTPException(
            status_code=404,
            detail="Interview not found"
        )

    if interview.status == "Cancelled":
        raise HTTPException(
            status_code=400,
            detail="Cancelled interview cannot be completed"
        )

    if interview.status == "Completed":
        raise HTTPException(
            status_code=400,
            detail="Interview is already completed"
        )

    interview.status = "Completed"

    db.commit()
    db.refresh(interview)

    return interview
