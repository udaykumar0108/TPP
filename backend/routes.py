from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from sqlalchemy import func
from datetime import date, datetime, timezone, timedelta
from urllib.parse import urlparse
from typing import Optional
import secrets

from app.models import learning as models
from app.models import StudentProfile, User
from app.core.dependencies import require_roles
from app.database import get_db
import schemas

student = Depends(require_roles("STUDENT"))
coordinator = Depends(require_roles("TPO"))
member = Depends(require_roles("TPO", "STUDENT"))


def check_owner(actual: int, expected: int):
    if actual != expected:
        raise HTTPException(status_code=403, detail="Access denied for this account")



# =====================================================
# ROUTERS FOR MODULES 16, 18, 19, 21
# =====================================================

# MODULE 18

training_router = APIRouter(
    prefix="/api/training-programs",
    tags=["Training Management"]
)

training_enrollment_router = APIRouter(
    prefix="/api/training-enrollments",
    tags=["Training Enrollments"]
)

training_certificate_router = APIRouter(
    prefix="/api/certificates",
    tags=["Training Certificates"]
)

# MODULE 19

mentor_router = APIRouter(
    prefix="/api",
    tags=["Career Guidance & Mentorship"]
)

# MODULE 16

academic_project_router = APIRouter(
    prefix="/api/academic-projects",
    tags=["Academic Projects Management"]
)

# MODULE 21

overseas_router = APIRouter(
    prefix="/api/overseas-education",
    tags=["Overseas Education"]
)


# =====================================================
def get_training_program_or_404(db, program_id):
    program = db.query(models.TrainingProgram).filter(
        models.TrainingProgram.id == program_id
    ).first()

    if not program:
        raise HTTPException(
            status_code=404,
            detail="Training program not found"
        )

    return program


def get_training_enrollment_or_404(db, enrollment_id):
    enrollment = db.query(models.TrainingEnrollment).filter(
        models.TrainingEnrollment.id == enrollment_id
    ).first()

    if not enrollment:
        raise HTTPException(
            status_code=404,
            detail="Training enrollment not found"
        )

    return enrollment


def validate_training_deadline(enrollment_deadline):
    if enrollment_deadline < date.today():
        raise HTTPException(
            status_code=400,
            detail="Enrollment deadline cannot be in the past"
        )


def validate_certificate_url(url):
    if url:
        parsed_url = urlparse(url)

        if parsed_url.scheme not in ["http", "https"] or not parsed_url.netloc:
            raise HTTPException(
                status_code=400,
                detail="Enter a valid HTTP or HTTPS certificate URL"
            )


# =====================================================
# MODULE 18 - TRAINING PROGRAM APIs
# =====================================================

@training_router.post(
    "/",
    response_model=schemas.TrainingProgramResponse
)
def create_training_program(
    program: schemas.TrainingProgramCreate,
    db: Session = Depends(get_db),
    user: User = coordinator,
):
    check_owner(program.provider_id, user.id)
    validate_training_deadline(program.enrollment_deadline)

    new_program = models.TrainingProgram(**program.model_dump())

    db.add(new_program)
    db.commit()
    db.refresh(new_program)

    return new_program


@training_router.get(
    "/",
    response_model=list[schemas.TrainingProgramResponse]
)
def get_training_programs(
    include_unpublished: bool = False,
    provider_id: Optional[int] = None,
    domain: Optional[str] = None,
    db: Session = Depends(get_db),
    user: User = member,
):
    if provider_id is not None:
        check_owner(provider_id, user.id)
    if include_unpublished:
        include_unpublished = user.role == "TPO"
        provider_id = user.id if include_unpublished else None
    query = db.query(models.TrainingProgram)

    if not include_unpublished:
        query = query.filter(
            models.TrainingProgram.is_published == True
        )

    if provider_id is not None:
        query = query.filter(
            models.TrainingProgram.provider_id == provider_id
        )

    if domain:
        query = query.filter(
            models.TrainingProgram.domain.ilike(f"%{domain}%")
        )

    return query.order_by(
        models.TrainingProgram.created_at.desc()
    ).all()


@training_router.get(
    "/{program_id}",
    response_model=schemas.TrainingProgramResponse
)
def get_training_program(
    program_id: int,
    db: Session = Depends(get_db),
    user: User = member,
):
    record = db.get(models.TrainingProgram, program_id)
    if record and not record.is_published:
        check_owner(record.provider_id, user.id)
    return get_training_program_or_404(db, program_id)


@training_router.patch(
    "/{program_id}",
    response_model=schemas.TrainingProgramResponse
)
def update_training_program(
    program_id: int,
    provider_id: int,
    updated_data: schemas.TrainingProgramUpdate,
    db: Session = Depends(get_db),
    user: User = coordinator,
):
    if provider_id is not None:
        check_owner(provider_id, user.id)
    program = get_training_program_or_404(db, program_id)

    if program.provider_id != provider_id:
        raise HTTPException(
            status_code=403,
            detail="You are not authorized to update this training program"
        )

    update_values = updated_data.model_dump(exclude_unset=True)

    if "enrollment_deadline" in update_values:
        if update_values["enrollment_deadline"] is None:
            raise HTTPException(
                status_code=400,
                detail="Enrollment deadline cannot be empty"
            )

        validate_training_deadline(
            update_values["enrollment_deadline"]
        )

    for key, value in update_values.items():
        setattr(program, key, value)

    db.commit()
    db.refresh(program)

    return program


# =====================================================
# MODULE 18 - STUDENT ENROLLMENT APIs
# =====================================================

@training_router.post(
    "/{program_id}/enroll",
    response_model=schemas.TrainingEnrollmentResponse
)
def enroll_in_training(
    program_id: int,
    enrollment_data: schemas.TrainingEnrollmentCreate,
    db: Session = Depends(get_db),
    user: User = student,
):
    check_owner(enrollment_data.student_id, user.id)
    program = get_training_program_or_404(db, program_id)

    if not program.is_published:
        raise HTTPException(
            status_code=400,
            detail="This training program is not published"
        )

    if program.enrollment_deadline < date.today():
        raise HTTPException(
            status_code=400,
            detail="Training enrollment deadline has passed"
        )

    student = db.query(StudentProfile).filter(
        StudentProfile.user_id == enrollment_data.student_id
    ).first()

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student profile not found. Please create your profile first."
        )

    existing = db.query(models.TrainingEnrollment).filter(
        models.TrainingEnrollment.student_id == enrollment_data.student_id,
        models.TrainingEnrollment.training_program_id == program_id
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="You are already enrolled in this training program"
        )

    new_enrollment = models.TrainingEnrollment(
        student_id=enrollment_data.student_id,
        provider_id=program.provider_id,
        training_program_id=program.id
    )

    db.add(new_enrollment)

    try:
        db.commit()
        db.refresh(new_enrollment)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="You are already enrolled in this training program"
        )

    return new_enrollment


@training_router.get(
    "/{program_id}/enrollments",
    response_model=list[schemas.TrainingEnrollmentResponse]
)
def get_training_enrollments(
    program_id: int,
    provider_id: int,
    db: Session = Depends(get_db),
    user: User = member,
):
    if provider_id is not None:
        check_owner(provider_id, user.id)
    program = get_training_program_or_404(db, program_id)

    if user.role == "STUDENT":
        return db.query(models.TrainingEnrollment).filter_by(
            training_program_id=program_id, student_id=user.id
        ).all()
    if program.provider_id != provider_id:
        raise HTTPException(
            status_code=403,
            detail="You are not authorized to view these enrollments"
        )

    return db.query(models.TrainingEnrollment).filter(
        models.TrainingEnrollment.training_program_id == program_id,
        models.TrainingEnrollment.provider_id == provider_id
    ).order_by(
        models.TrainingEnrollment.enrolled_at.desc()
    ).all()


# =====================================================
# MODULE 18 - ATTENDANCE APIs
# =====================================================

@training_enrollment_router.post(
    "/{enrollment_id}/attendance",
    response_model=schemas.TrainingAttendanceResponse
)
def mark_training_attendance(
    enrollment_id: int,
    provider_id: int,
    attendance_data: schemas.TrainingAttendanceCreate,
    db: Session = Depends(get_db),
    user: User = coordinator,
):
    if provider_id is not None:
        check_owner(provider_id, user.id)
    enrollment = get_training_enrollment_or_404(db, enrollment_id)

    if enrollment.provider_id != provider_id:
        raise HTTPException(
            status_code=403,
            detail="You are not authorized to mark this attendance"
        )

    if enrollment.is_completed:
        raise HTTPException(
            status_code=400,
            detail="Attendance cannot be changed after training completion"
        )

    attendance = models.TrainingAttendance(
        enrollment_id=enrollment.id,
        student_id=enrollment.student_id,
        provider_id=enrollment.provider_id,
        **attendance_data.model_dump()
    )

    db.add(attendance)

    try:
        db.commit()
        db.refresh(attendance)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Attendance for this session has already been recorded"
        )

    return attendance


@training_enrollment_router.get(
    "/{enrollment_id}/attendance",
    response_model=list[schemas.TrainingAttendanceResponse]
)
def get_training_attendance(
    enrollment_id: int,
    provider_id: Optional[int] = None,
    student_id: Optional[int] = None,
    db: Session = Depends(get_db),
    user: User = member,
):
    if provider_id is not None:
        check_owner(provider_id, user.id)
    if student_id is not None:
        check_owner(student_id, user.id)
    provider_id, student_id = (user.id, None) if user.role == "TPO" else (None, user.id)
    enrollment = get_training_enrollment_or_404(db, enrollment_id)

    if provider_id is not None:
        if enrollment.provider_id != provider_id:
            raise HTTPException(
                status_code=403,
                detail="You are not authorized to view this attendance"
            )

    elif student_id is not None:
        if enrollment.student_id != student_id:
            raise HTTPException(
                status_code=403,
                detail="You are not authorized to view this attendance"
            )

    else:
        raise HTTPException(
            status_code=400,
            detail="Provide provider_id or student_id"
        )

    return db.query(models.TrainingAttendance).filter(
        models.TrainingAttendance.enrollment_id == enrollment_id
    ).order_by(
        models.TrainingAttendance.attendance_date
    ).all()


# =====================================================
# MODULE 18 - PROGRESS TRACKING
# =====================================================

@training_enrollment_router.patch(
    "/{enrollment_id}/progress",
    response_model=schemas.TrainingEnrollmentResponse
)
def update_training_progress(
    enrollment_id: int,
    provider_id: int,
    progress_data: schemas.TrainingProgressUpdate,
    db: Session = Depends(get_db),
    user: User = coordinator,
):
    if provider_id is not None:
        check_owner(provider_id, user.id)
    enrollment = get_training_enrollment_or_404(db, enrollment_id)

    if enrollment.provider_id != provider_id:
        raise HTTPException(
            status_code=403,
            detail="You are not authorized to update this enrollment"
        )

    if enrollment.is_completed:
        raise HTTPException(
            status_code=400,
            detail="Completed training progress cannot be changed"
        )

    enrollment.progress = progress_data.progress
    enrollment.notes = progress_data.notes

    db.commit()
    db.refresh(enrollment)

    return enrollment


# =====================================================
# MODULE 18 - TRAINING COMPLETION
# =====================================================

@training_enrollment_router.post(
    "/{enrollment_id}/complete",
    response_model=schemas.TrainingEnrollmentResponse
)
def complete_training(
    enrollment_id: int,
    provider_id: int,
    completion_data: schemas.TrainingComplete,
    db: Session = Depends(get_db),
    user: User = coordinator,
):
    if provider_id is not None:
        check_owner(provider_id, user.id)
    enrollment = get_training_enrollment_or_404(db, enrollment_id)

    if enrollment.provider_id != provider_id:
        raise HTTPException(
            status_code=403,
            detail="You are not authorized to complete this training"
        )

    if enrollment.is_completed:
        raise HTTPException(
            status_code=400,
            detail="Training is already completed"
        )

    if completion_data.issue_certificate:
        validate_certificate_url(completion_data.certificate_url)

        existing_certificate = db.query(models.TrainingCertificate).filter(
            models.TrainingCertificate.enrollment_id == enrollment_id
        ).first()

        if existing_certificate:
            raise HTTPException(
                status_code=409,
                detail="Certificate has already been issued"
            )

    enrollment.progress = 100
    enrollment.is_completed = True
    enrollment.status = "Completed"
    enrollment.completed_at = datetime.now(timezone.utc)
    enrollment.notes = completion_data.notes

    try:
        if completion_data.issue_certificate:
            certificate_reference = (
                completion_data.certificate_reference
                or f"TRN-{enrollment.id}-{secrets.token_hex(6).upper()}"
            )

            certificate = models.TrainingCertificate(
                enrollment_id=enrollment.id,
                student_id=enrollment.student_id,
                provider_id=enrollment.provider_id,
                training_program_id=enrollment.training_program_id,
                certificate_reference=certificate_reference,
                certificate_url=completion_data.certificate_url
            )

            db.add(certificate)

        db.commit()
        db.refresh(enrollment)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Certificate reference already exists or certificate has already been issued"
        )

    return enrollment


# =====================================================
# MODULE 18 - CERTIFICATE APIs
# =====================================================

@training_certificate_router.get(
    "/",
    response_model=list[schemas.TrainingCertificateResponse]
)
def get_training_certificates(
    student_id: Optional[int] = None,
    provider_id: Optional[int] = None,
    db: Session = Depends(get_db),
    user: User = member,
):
    if student_id is not None:
        check_owner(student_id, user.id)
    if provider_id is not None:
        check_owner(provider_id, user.id)
    provider_id, student_id = (user.id, None) if user.role == "TPO" else (None, user.id)
    if student_id is None and provider_id is None:
        raise HTTPException(
            status_code=400,
            detail="Provide student_id or provider_id"
        )

    query = db.query(models.TrainingCertificate)

    if student_id is not None:
        query = query.filter(
            models.TrainingCertificate.student_id == student_id
        )

    if provider_id is not None:
        query = query.filter(
            models.TrainingCertificate.provider_id == provider_id
        )

    return query.order_by(
        models.TrainingCertificate.issued_at.desc()
    ).all()


@training_certificate_router.get(
    "/{certificate_id}",
    response_model=schemas.TrainingCertificateResponse
)
def get_training_certificate(
    certificate_id: int,
    student_id: Optional[int] = None,
    provider_id: Optional[int] = None,
    db: Session = Depends(get_db),
    user: User = member,
):
    if student_id is not None:
        check_owner(student_id, user.id)
    if provider_id is not None:
        check_owner(provider_id, user.id)
    provider_id, student_id = (user.id, None) if user.role == "TPO" else (None, user.id)
    certificate = db.query(models.TrainingCertificate).filter(
        models.TrainingCertificate.id == certificate_id
    ).first()

    if not certificate:
        raise HTTPException(
            status_code=404,
            detail="Certificate not found"
        )

    if student_id is None and provider_id is None:
        raise HTTPException(
            status_code=400,
            detail="Provide student_id or provider_id"
        )

    if student_id is not None and certificate.student_id != student_id:
        raise HTTPException(
            status_code=403,
            detail="You are not authorized to access this certificate"
        )

    if provider_id is not None and certificate.provider_id != provider_id:
        raise HTTPException(
            status_code=403,
            detail="You are not authorized to access this certificate"
        )

    return certificate


# =====================================================
# MODULE 19 - CAREER GUIDANCE & MENTORSHIP
# =====================================================

def get_mentor_or_404(db, mentor_id):
    mentor = db.query(models.Mentor).filter(
        models.Mentor.id == mentor_id
    ).first()

    if not mentor:
        raise HTTPException(
            status_code=404,
            detail="Mentor not found"
        )

    return mentor


def get_mentorship_request_or_404(db, request_id):
    request = db.query(models.MentorshipRequest).filter(
        models.MentorshipRequest.id == request_id
    ).first()

    if not request:
        raise HTTPException(
            status_code=404,
            detail="Mentorship request not found"
        )

    return request


# BASIC OWNERSHIP CHECK
# This is NOT a replacement for authenticated user identity.

def verify_mentorship_ownership(
    mentorship_request,
    student_name=None,
    mentor_id=None
):
    student_name = student_name.strip() if student_name else None

    if bool(student_name) == (mentor_id is not None):
        raise HTTPException(
            status_code=400,
            detail="Provide exactly one of student_name or mentor_id"
        )

    if student_name is not None:
        if mentorship_request.student_name.strip().casefold() != student_name.casefold():
            raise HTTPException(
                status_code=403,
                detail="You do not have access to this mentorship request"
            )

    if mentor_id is not None:
        if mentorship_request.mentor_id != mentor_id:
            raise HTTPException(
                status_code=403,
                detail="You do not have access to this mentorship request"
            )


def parse_mentorship_time(session_time):
    for time_format in ("%I:%M %p", "%H:%M"):
        try:
            return datetime.strptime(
                session_time.strip(),
                time_format
            ).time()
        except ValueError:
            continue

    raise HTTPException(
        status_code=400,
        detail="Invalid session time. Use a format such as 10:00 AM"
    )


def validate_mentorship_datetime(session_date, session_time):
    if session_date < date.today():
        raise HTTPException(
            status_code=400,
            detail="Session date cannot be in the past"
        )

    parsed_time = parse_mentorship_time(session_time)
    session_datetime = datetime.combine(session_date, parsed_time)

    if session_datetime <= datetime.now():
        raise HTTPException(
            status_code=400,
            detail="Session date and time must be in the future"
        )


def check_mentorship_conflict(
    db,
    mentor_id,
    session_date,
    session_time,
    exclude_id=None
):
    """
    Each confirmed mentorship session occupies 60 minutes.
    Reject overlapping confirmed sessions for the same mentor.
    """

    new_start_time = parse_mentorship_time(session_time)
    new_start = datetime.combine(session_date, new_start_time)
    new_end = new_start + timedelta(minutes=60)

    query = db.query(models.MentorshipRequest).filter(
        models.MentorshipRequest.mentor_id == mentor_id,
        models.MentorshipRequest.session_date == session_date,
        models.MentorshipRequest.status == "Confirmed"
    )

    if exclude_id is not None:
        query = query.filter(
            models.MentorshipRequest.id != exclude_id
        )

    for existing in query.all():
        existing_start_time = parse_mentorship_time(
            existing.session_time
        )

        existing_start = datetime.combine(
            existing.session_date,
            existing_start_time
        )

        existing_end = existing_start + timedelta(minutes=60)

        if new_start < existing_end and new_end > existing_start:
            raise HTTPException(
                status_code=409,
                detail="This mentor already has an overlapping confirmed session"
            )


# 1. CREATE MENTOR

@mentor_router.post(
    "/mentors",
    response_model=schemas.MentorResponse
)
def create_mentor(
    mentor_data: schemas.MentorCreate,
    db: Session = Depends(get_db),
    user: User = coordinator,
):
    new_mentor = models.Mentor(owner_id=user.id, **mentor_data.model_dump())

    db.add(new_mentor)

    try:
        db.commit()
        db.refresh(new_mentor)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="A mentor with this email address already exists"
        )

    return new_mentor


# 2. GET / SEARCH MENTORS

@mentor_router.get(
    "/mentors",
    response_model=list[schemas.MentorResponse]
)
def get_mentors(
    search: Optional[str] = None,
    include_inactive: bool = False,
    db: Session = Depends(get_db),
    user: User = member,
):
    query = db.query(models.Mentor)
    if user.role == "TPO":
        query = query.filter_by(owner_id=user.id)

    if not include_inactive:
        query = query.filter(
            models.Mentor.is_active == True
        )

    if search:
        search_value = f"%{search}%"

        query = query.filter(
            models.Mentor.name.ilike(search_value)
            | models.Mentor.expertise.ilike(search_value)
            | models.Mentor.designation.ilike(search_value)
        )

    return query.order_by(models.Mentor.name).all()


# 3. GET ONE MENTOR

@mentor_router.get(
    "/mentors/{mentor_id}",
    response_model=schemas.MentorResponse
)
def get_mentor(
    mentor_id: int,
    db: Session = Depends(get_db),
    user: User = member,
):
    mentor = get_mentor_or_404(db, mentor_id)

    if not mentor.is_active:
        raise HTTPException(
            status_code=404,
            detail="Mentor is not available"
        )

    return mentor


# 4. UPDATE MENTOR

@mentor_router.put(
    "/mentors/{mentor_id}",
    response_model=schemas.MentorResponse
)
def update_mentor(
    mentor_id: int,
    updated_data: schemas.MentorUpdate,
    db: Session = Depends(get_db),
    user: User = coordinator,
):
    check_owner(get_mentor_or_404(db, mentor_id).owner_id, user.id)
    mentor = get_mentor_or_404(db, mentor_id)

    update_values = updated_data.model_dump(exclude_unset=True)

    for key, value in update_values.items():
        setattr(mentor, key, value)

    try:
        db.commit()
        db.refresh(mentor)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="A mentor with this email address already exists"
        )

    return mentor


# 5. DEACTIVATE MENTOR

@mentor_router.delete("/mentors/{mentor_id}")
def delete_mentor(
    mentor_id: int,
    db: Session = Depends(get_db),
    user: User = coordinator,
):
    check_owner(get_mentor_or_404(db, mentor_id).owner_id, user.id)
    mentor = get_mentor_or_404(db, mentor_id)

    mentor.is_active = False

    db.commit()

    return {
        "message": "Mentor deactivated successfully"
    }


# 6. ADD AVAILABILITY

@mentor_router.post(
    "/mentors/{mentor_id}/availability",
    response_model=schemas.MentorAvailabilityResponse
)
def add_mentor_availability(
    mentor_id: int,
    availability_data: schemas.MentorAvailabilityCreate,
    db: Session = Depends(get_db),
    user: User = coordinator,
):
    check_owner(get_mentor_or_404(db, mentor_id).owner_id, user.id)
    mentor = get_mentor_or_404(db, mentor_id)

    if not mentor.is_active:
        raise HTTPException(
            status_code=400,
            detail="Cannot add availability for an inactive mentor"
        )

    slot_time = availability_data.slot_time.strip()

    if not slot_time:
        raise HTTPException(
            status_code=400,
            detail="Availability time cannot be empty"
        )

    parse_mentorship_time(slot_time)
    existing = db.query(models.MentorAvailability).filter(
        models.MentorAvailability.mentor_id == mentor_id,
        models.MentorAvailability.slot_time == slot_time
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="This availability slot already exists"
        )

    new_availability = models.MentorAvailability(
        mentor_id=mentor_id,
        slot_time=slot_time,
        is_available=True
    )

    db.add(new_availability)

    try:
        db.commit()
        db.refresh(new_availability)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="This availability slot already exists"
        )

    return new_availability


# 7. GET AVAILABILITY

@mentor_router.get(
    "/mentors/{mentor_id}/availability",
    response_model=list[schemas.MentorAvailabilityResponse]
)
def get_mentor_availability(
    mentor_id: int,
    db: Session = Depends(get_db),
    user: User = member,
):
    get_mentor_or_404(db, mentor_id)

    return db.query(models.MentorAvailability).filter(
        models.MentorAvailability.mentor_id == mentor_id,
        models.MentorAvailability.is_available == True
    ).order_by(
        models.MentorAvailability.id
    ).all()


# 8. BOOK MENTORSHIP SESSION

@mentor_router.post(
    "/mentorship-requests",
    response_model=schemas.MentorshipRequestResponse
)
def create_mentorship_request(
    request_data: schemas.MentorshipRequestCreate,
    db: Session = Depends(get_db),
    user: User = student,
):
    request_data.student_name = user.full_name
    mentor = get_mentor_or_404(db, request_data.mentor_id)

    if not mentor.is_active:
        raise HTTPException(
            status_code=400,
            detail="This mentor is currently unavailable"
        )

    validate_mentorship_datetime(
        request_data.session_date,
        request_data.session_time
    )

    availability = db.query(models.MentorAvailability).filter(
        models.MentorAvailability.mentor_id == request_data.mentor_id,
        models.MentorAvailability.slot_time == request_data.session_time,
        models.MentorAvailability.is_available == True
    ).first()

    if not availability:
        raise HTTPException(
            status_code=400,
            detail="The selected time is not available for this mentor"
        )

    check_mentorship_conflict(
        db,
        request_data.mentor_id,
        request_data.session_date,
        request_data.session_time
    )

    new_request = models.MentorshipRequest(
        student_id=user.id, **request_data.model_dump(),
        status="Confirmed"
    )

    db.add(new_request)

    try:
        db.commit()
        db.refresh(new_request)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Unable to book this mentorship session"
        )

    return new_request


# 9. GET MENTORSHIP REQUESTS

@mentor_router.get(
    "/mentorship-requests",
    response_model=list[schemas.MentorshipRequestResponse]
)
def get_mentorship_requests(
    student_name: Optional[str] = None,
    mentor_id: Optional[int] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    user: User = member,
):
    if user.role == "STUDENT":
        student_name = user.full_name
        mentor_id = None
    elif mentor_id is None:
        raise HTTPException(403, "Choose your mentor")
    student_name = student_name.strip() if student_name else None

    if bool(student_name) == (mentor_id is not None):
        raise HTTPException(
            status_code=400,
            detail="Provide exactly one of student_name or mentor_id"
        )

    query = db.query(models.MentorshipRequest)

    if user.role == "STUDENT":
        query = query.filter(models.MentorshipRequest.student_id == user.id)
    else:
        check_owner(get_mentor_or_404(db, mentor_id).owner_id, user.id)
    if student_name:
        query = query.filter(
            func.lower(
                func.trim(models.MentorshipRequest.student_name)
            ) == student_name.casefold()
        )

    if mentor_id is not None:
        query = query.filter(
            models.MentorshipRequest.mentor_id == mentor_id
        )

    if status:
        query = query.filter(
            models.MentorshipRequest.status == status
        )

    return query.order_by(
        models.MentorshipRequest.session_date,
        models.MentorshipRequest.session_time
    ).all()


# 10. GET ONE REQUEST

@mentor_router.get(
    "/mentorship-requests/{request_id}",
    response_model=schemas.MentorshipRequestResponse
)
def get_mentorship_request(
    request_id: int,
    student_name: Optional[str] = None,
    mentor_id: Optional[int] = None,
    db: Session = Depends(get_db),
    user: User = member,
):
    if user.role == "STUDENT":
        student_name = user.full_name
        mentor_id = None
    elif mentor_id is None:
        raise HTTPException(403, "Choose your mentor")
    mentorship_request = get_mentorship_request_or_404(
        db,
        request_id
    )

    if user.role == "STUDENT":
        check_owner(mentorship_request.student_id, user.id)
    else:
        check_owner(get_mentor_or_404(db, mentorship_request.mentor_id).owner_id, user.id)
    verify_mentorship_ownership(
        mentorship_request,
        student_name,
        mentor_id
    )

    return mentorship_request


# 11. RESCHEDULE SESSION

@mentor_router.put(
    "/mentorship-requests/{request_id}/reschedule",
    response_model=schemas.MentorshipRequestResponse
)
def reschedule_mentorship_request(
    request_id: int,
    updated_data: schemas.MentorshipRequestUpdate,
    student_name: Optional[str] = None,
    mentor_id: Optional[int] = None,
    db: Session = Depends(get_db),
    user: User = student,
):
    if user.role == "STUDENT":
        student_name = user.full_name
        mentor_id = None
    elif mentor_id is None:
        raise HTTPException(403, "Choose your mentor")
    mentorship_request = get_mentorship_request_or_404(
        db,
        request_id
    )

    if user.role == "STUDENT":
        check_owner(mentorship_request.student_id, user.id)
    else:
        check_owner(get_mentor_or_404(db, mentorship_request.mentor_id).owner_id, user.id)
    verify_mentorship_ownership(
        mentorship_request,
        student_name,
        mentor_id
    )

    if mentorship_request.status != "Confirmed":
        raise HTTPException(
            status_code=400,
            detail="Only confirmed sessions can be rescheduled"
        )

    validate_mentorship_datetime(
        updated_data.session_date,
        updated_data.session_time
    )

    availability = db.query(models.MentorAvailability).filter(
        models.MentorAvailability.mentor_id == mentorship_request.mentor_id,
        models.MentorAvailability.slot_time == updated_data.session_time,
        models.MentorAvailability.is_available == True
    ).first()

    if not availability:
        raise HTTPException(
            status_code=400,
            detail="The selected time is not available for this mentor"
        )

    check_mentorship_conflict(
        db,
        mentorship_request.mentor_id,
        updated_data.session_date,
        updated_data.session_time,
        exclude_id=request_id
    )

    mentorship_request.session_date = updated_data.session_date
    mentorship_request.session_time = updated_data.session_time

    db.commit()
    db.refresh(mentorship_request)

    return mentorship_request


# 12. UPDATE REQUEST STATUS

@mentor_router.patch(
    "/mentorship-requests/{request_id}/status",
    response_model=schemas.MentorshipRequestResponse
)
def update_mentorship_status(
    request_id: int,
    updated_data: schemas.MentorshipStatusUpdate,
    student_name: Optional[str] = None,
    mentor_id: Optional[int] = None,
    db: Session = Depends(get_db),
    user: User = member,
):
    if user.role == "STUDENT":
        student_name = user.full_name
        mentor_id = None
    elif mentor_id is None:
        raise HTTPException(403, "Choose your mentor")
    mentorship_request = get_mentorship_request_or_404(
        db,
        request_id
    )

    if user.role == "STUDENT":
        check_owner(mentorship_request.student_id, user.id)
    else:
        check_owner(get_mentor_or_404(db, mentorship_request.mentor_id).owner_id, user.id)
    verify_mentorship_ownership(
        mentorship_request,
        student_name,
        mentor_id
    )

    new_status = updated_data.status
    if user.role == "STUDENT" and new_status != "Cancelled":
        raise HTTPException(403, "Only a coordinator can confirm or complete sessions")
    current_status = mentorship_request.status

    if current_status in ["Cancelled", "Rejected", "Completed"]:
        raise HTTPException(
            status_code=400,
            detail="This mentorship request can no longer be changed"
        )

    if new_status == "Completed" and current_status != "Confirmed":
        raise HTTPException(
            status_code=400,
            detail="Only confirmed sessions can be completed"
        )

    mentorship_request.status = new_status

    db.commit()
    db.refresh(mentorship_request)

    return mentorship_request


# 13. SUBMIT FEEDBACK

@mentor_router.post(
    "/mentorship-feedback",
    response_model=schemas.MentorshipFeedbackResponse
)
def create_mentorship_feedback(
    feedback_data: schemas.MentorshipFeedbackCreate,
    student_name: str,
    db: Session = Depends(get_db),
    user: User = student,
):
    if user.role == "STUDENT":
        student_name = user.full_name
    mentorship_request = get_mentorship_request_or_404(
        db,
        feedback_data.request_id
    )

    if user.role == "STUDENT":
        check_owner(mentorship_request.student_id, user.id)
    else:
        check_owner(get_mentor_or_404(db, mentorship_request.mentor_id).owner_id, user.id)
    verify_mentorship_ownership(
        mentorship_request,
        student_name=student_name
    )

    if mentorship_request.status != "Completed":
        raise HTTPException(
            status_code=400,
            detail="Feedback can only be submitted after session completion"
        )

    existing_feedback = db.query(models.MentorshipFeedback).filter(
        models.MentorshipFeedback.request_id == feedback_data.request_id
    ).first()

    if existing_feedback:
        raise HTTPException(
            status_code=409,
            detail="Feedback has already been submitted for this session"
        )

    new_feedback = models.MentorshipFeedback(
        **feedback_data.model_dump()
    )

    db.add(new_feedback)

    try:
        db.commit()
        db.refresh(new_feedback)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Feedback has already been submitted for this session"
        )

    return new_feedback


# 14. GET FEEDBACK

@mentor_router.get(
    "/mentorship-feedback",
    response_model=list[schemas.MentorshipFeedbackResponse]
)
def get_mentorship_feedback(
    request_id: Optional[int] = None,
    student_name: Optional[str] = None,
    mentor_id: Optional[int] = None,
    db: Session = Depends(get_db),
    user: User = member,
):
    if user.role == "STUDENT":
        student_name = user.full_name
        mentor_id = None
    elif mentor_id is None:
        raise HTTPException(403, "Choose your mentor")
    student_name = student_name.strip() if student_name else None

    if bool(student_name) == (mentor_id is not None):
        raise HTTPException(
            status_code=400,
            detail="Provide exactly one of student_name or mentor_id"
        )

    query = db.query(models.MentorshipFeedback).join(
        models.MentorshipRequest,
        models.MentorshipFeedback.request_id
        == models.MentorshipRequest.id
    )

    if request_id is not None:
        query = query.filter(
            models.MentorshipFeedback.request_id == request_id
        )

    if user.role == "STUDENT":
        query = query.filter(models.MentorshipRequest.student_id == user.id)
    else:
        check_owner(get_mentor_or_404(db, mentor_id).owner_id, user.id)
    if student_name:
        query = query.filter(
            func.lower(
                func.trim(models.MentorshipRequest.student_name)
            ) == student_name.casefold()
        )

    if mentor_id is not None:
        query = query.filter(
            models.MentorshipRequest.mentor_id == mentor_id
        )

    return query.order_by(
        models.MentorshipFeedback.created_at.desc()
    ).all()


# =====================================================
# MODULE 16 - ACADEMIC PROJECT MANAGEMENT
# =====================================================

def get_academic_project_or_404(db, project_id):
    project = db.query(models.AcademicProject).filter(
        models.AcademicProject.id == project_id
    ).first()

    if not project:
        raise HTTPException(
            status_code=404,
            detail="Academic project not found"
        )

    return project


def verify_project_owner(project, owner_id):
    if project.owner_id != owner_id:
        raise HTTPException(
            status_code=403,
            detail="You are not authorized to manage this project"
        )


# CREATE PROJECT

@academic_project_router.post(
    "/",
    response_model=schemas.AcademicProjectResponse
)
def create_academic_project(
    project_data: schemas.AcademicProjectCreate,
    db: Session = Depends(get_db),
    user: User = coordinator,
):
    check_owner(project_data.owner_id, user.id)
    new_project = models.AcademicProject(
        **project_data.model_dump()
    )

    db.add(new_project)
    db.commit()
    db.refresh(new_project)

    return new_project


# GET ALL PROJECTS

@academic_project_router.get(
    "/",
    response_model=list[schemas.AcademicProjectResponse]
)
def get_academic_projects(
    search: Optional[str] = None,
    domain: Optional[str] = None,
    include_unpublished: bool = False,
    owner_id: Optional[int] = None,
    db: Session = Depends(get_db),
    user: User = member,
):
    if owner_id is not None:
        check_owner(owner_id, user.id)
    if include_unpublished:
        include_unpublished = user.role == "TPO"
        owner_id = user.id if include_unpublished else None
    query = db.query(models.AcademicProject)

    if not include_unpublished:
        query = query.filter(
            models.AcademicProject.is_published == True
        )

    if owner_id is not None:
        query = query.filter(
            models.AcademicProject.owner_id == owner_id
        )

    if search:
        search_value = f"%{search}%"

        query = query.filter(
            models.AcademicProject.title.ilike(search_value)
            | models.AcademicProject.description.ilike(search_value)
            | models.AcademicProject.technologies.ilike(search_value)
        )

    if domain:
        query = query.filter(
            models.AcademicProject.domain.ilike(f"%{domain}%")
        )

    return query.order_by(
        models.AcademicProject.created_at.desc()
    ).all()


# GET ONE PROJECT

@academic_project_router.get(
    "/{project_id}",
    response_model=schemas.AcademicProjectResponse
)
def get_academic_project(
    project_id: int,
    db: Session = Depends(get_db),
    user: User = member,
):
    record = db.get(models.AcademicProject, project_id)
    if record and not record.is_published:
        check_owner(record.owner_id, user.id)
    return get_academic_project_or_404(db, project_id)


# UPDATE PROJECT

@academic_project_router.patch(
    "/{project_id}",
    response_model=schemas.AcademicProjectResponse
)
def update_academic_project(
    project_id: int,
    owner_id: int,
    updated_data: schemas.AcademicProjectUpdate,
    db: Session = Depends(get_db),
    user: User = coordinator,
):
    if owner_id is not None:
        check_owner(owner_id, user.id)
    project = get_academic_project_or_404(db, project_id)

    verify_project_owner(project, owner_id)

    if project.status in ["Completed", "Cancelled"]:
        raise HTTPException(
            status_code=400,
            detail="Completed or cancelled projects cannot be modified"
        )

    update_values = updated_data.model_dump(exclude_unset=True)

    if (
        update_values.get("status") == "Completed"
        and update_values.get("progress", project.progress) != 100
    ):
        raise HTTPException(
            status_code=400,
            detail="Project progress must be 100 before completion"
        )

    for key, value in update_values.items():
        setattr(project, key, value)

    db.commit()
    db.refresh(project)

    return project


# APPLY FOR PROJECT

@academic_project_router.post(
    "/{project_id}/apply",
    response_model=schemas.AcademicProjectApplicationResponse
)
def apply_for_academic_project(
    project_id: int,
    application_data: schemas.AcademicProjectApplicationCreate,
    db: Session = Depends(get_db),
    user: User = student,
):
    check_owner(application_data.student_id, user.id)
    project = get_academic_project_or_404(db, project_id)

    if not project.is_published:
        raise HTTPException(
            status_code=400,
            detail="This project is not published"
        )

    if project.status != "Open":
        raise HTTPException(
            status_code=400,
            detail="Applications are closed for this project"
        )

    existing = db.query(models.AcademicProjectApplication).filter(
        models.AcademicProjectApplication.project_id == project_id,
        models.AcademicProjectApplication.student_id == application_data.student_id
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="You have already applied for this project"
        )

    new_application = models.AcademicProjectApplication(
        project_id=project_id,
        student_id=user.id
    )

    db.add(new_application)

    try:
        db.commit()
        db.refresh(new_application)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="You have already applied for this project"
        )

    return new_application


# GET PROJECT PARTICIPANTS

@academic_project_router.get(
    "/{project_id}/participants",
    response_model=list[schemas.AcademicProjectApplicationResponse]
)
def get_academic_project_participants(
    project_id: int,
    owner_id: int,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    user: User = member,
):
    if owner_id is not None:
        check_owner(owner_id, user.id)
    project = get_academic_project_or_404(db, project_id)

    if user.role == "TPO":
        verify_project_owner(project, user.id)

    query = db.query(models.AcademicProjectApplication).filter(
        models.AcademicProjectApplication.project_id == project_id
    )

    if user.role == "STUDENT":
        query = query.filter_by(student_id=user.id)
    if status:
        if status not in ["Applied", "Selected", "Rejected"]:
            raise HTTPException(
                status_code=400,
                detail="Invalid application status"
            )

        query = query.filter(
            models.AcademicProjectApplication.status == status
        )

    return query.order_by(
        models.AcademicProjectApplication.applied_at.desc()
    ).all()


# SELECT PROJECT TEAM

@academic_project_router.post(
    "/{project_id}/select-team",
    response_model=list[schemas.AcademicProjectApplicationResponse]
)
def select_academic_project_team(
    project_id: int,
    owner_id: int,
    selection_data: schemas.AcademicProjectTeamSelection,
    db: Session = Depends(get_db),
    user: User = coordinator,
):
    if owner_id is not None:
        check_owner(owner_id, user.id)
    project = get_academic_project_or_404(db, project_id)

    verify_project_owner(project, owner_id)

    if project.status in ["Completed", "Cancelled"]:
        raise HTTPException(
            status_code=400,
            detail="Team cannot be changed for this project"
        )

    student_ids = selection_data.student_ids

    if len(student_ids) != len(set(student_ids)):
        raise HTTPException(
            status_code=400,
            detail="Duplicate student IDs are not allowed"
        )

    if len(student_ids) > project.team_size:
        raise HTTPException(
            status_code=400,
            detail="Selected students exceed the project team size"
        )

    applications = db.query(models.AcademicProjectApplication).filter(
        models.AcademicProjectApplication.project_id == project_id
    ).all()

    application_map = {
        application.student_id: application
        for application in applications
    }

    for student_id in student_ids:
        if student_id not in application_map:
            raise HTTPException(
                status_code=404,
                detail=f"Application not found for student {student_id}"
            )

        if application_map[student_id].status == "Rejected":
            raise HTTPException(
                status_code=400,
                detail=f"Rejected application for student {student_id} cannot be selected"
            )

    for application in applications:
        if application.status == "Selected":
            application.status = "Applied"

    for student_id in student_ids:
        application = application_map[student_id]
        application.status = "Selected"
        application.reviewed_at = datetime.now(timezone.utc)

    if student_ids:
        project.status = "In Progress"

    db.commit()

    return db.query(models.AcademicProjectApplication).filter(
        models.AcademicProjectApplication.project_id == project_id
    ).all()


# SUBMIT PROJECT DELIVERABLE

@academic_project_router.post(
    "/{project_id}/submissions",
    response_model=schemas.AcademicProjectSubmissionResponse
)
def submit_academic_project_deliverable(
    project_id: int,
    submission_data: schemas.AcademicProjectSubmissionCreate,
    db: Session = Depends(get_db),
    user: User = student,
):
    check_owner(submission_data.student_id, user.id)
    project = get_academic_project_or_404(db, project_id)

    if project.status in ["Completed", "Cancelled"]:
        raise HTTPException(
            status_code=400,
            detail="Submissions are closed for this project"
        )

    application = db.query(models.AcademicProjectApplication).filter(
        models.AcademicProjectApplication.project_id == project_id,
        models.AcademicProjectApplication.student_id == submission_data.student_id,
        models.AcademicProjectApplication.status == "Selected"
    ).first()

    if not application:
        raise HTTPException(
            status_code=403,
            detail="Only selected team members can submit deliverables"
        )

    if submission_data.submission_url:
        parsed_url = urlparse(submission_data.submission_url)

        if parsed_url.scheme not in ["http", "https"] or not parsed_url.netloc:
            raise HTTPException(
                status_code=400,
                detail="Enter a valid HTTP or HTTPS submission URL"
            )

    new_submission = models.AcademicProjectSubmission(
        project_id=project_id,
        **submission_data.model_dump()
    )

    db.add(new_submission)
    db.commit()
    db.refresh(new_submission)

    return new_submission


# REVIEW PROJECT DELIVERABLE

@academic_project_router.patch(
    "/{project_id}/submissions/{submission_id}",
    response_model=schemas.AcademicProjectSubmissionResponse
)
def review_academic_project_submission(
    project_id: int,
    submission_id: int,
    owner_id: int,
    review_data: schemas.AcademicProjectSubmissionUpdate,
    db: Session = Depends(get_db),
    user: User = coordinator,
):
    if owner_id is not None:
        check_owner(owner_id, user.id)
    project = get_academic_project_or_404(db, project_id)

    verify_project_owner(project, owner_id)

    submission = db.query(models.AcademicProjectSubmission).filter(
        models.AcademicProjectSubmission.id == submission_id,
        models.AcademicProjectSubmission.project_id == project_id
    ).first()

    if not submission:
        raise HTTPException(
            status_code=404,
            detail="Project submission not found"
        )

    submission.status = review_data.status
    submission.feedback = review_data.feedback
    submission.reviewed_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(submission)

    return submission


# GET PROJECT SUBMISSIONS

@academic_project_router.get(
    "/{project_id}/submissions",
    response_model=list[schemas.AcademicProjectSubmissionResponse]
)
def get_academic_project_submissions(
    project_id: int,
    owner_id: Optional[int] = None,
    student_id: Optional[int] = None,
    db: Session = Depends(get_db),
    user: User = member,
):
    if owner_id is not None:
        check_owner(owner_id, user.id)
    if student_id is not None:
        check_owner(student_id, user.id)
    owner_id, student_id = (user.id, None) if user.role == "TPO" else (None, user.id)
    project = get_academic_project_or_404(db, project_id)

    if (owner_id is None) == (student_id is None):
        raise HTTPException(
            status_code=400,
            detail="Provide exactly one of owner_id or student_id"
        )

    query = db.query(models.AcademicProjectSubmission).filter(
        models.AcademicProjectSubmission.project_id == project_id
    )

    if owner_id is not None:
        verify_project_owner(project, owner_id)

    else:
        application = db.query(models.AcademicProjectApplication).filter(
            models.AcademicProjectApplication.project_id == project_id,
            models.AcademicProjectApplication.student_id == student_id,
            models.AcademicProjectApplication.status == "Selected"
        ).first()

        if not application:
            return []

        query = query.filter(
            models.AcademicProjectSubmission.student_id == student_id
        )

    return query.order_by(
        models.AcademicProjectSubmission.submitted_at.desc()
    ).all()


# SUBMIT PROJECT FEEDBACK

@academic_project_router.post(
    "/{project_id}/feedback",
    response_model=schemas.AcademicProjectFeedbackResponse
)
def create_academic_project_feedback(
    project_id: int,
    feedback_data: schemas.AcademicProjectFeedbackCreate,
    db: Session = Depends(get_db),
    user: User = student,
):
    check_owner(feedback_data.student_id, user.id)
    project = get_academic_project_or_404(db, project_id)

    if project.status != "Completed":
        raise HTTPException(
            status_code=400,
            detail="Feedback can only be submitted after project completion"
        )

    application = db.query(models.AcademicProjectApplication).filter(
        models.AcademicProjectApplication.project_id == project_id,
        models.AcademicProjectApplication.student_id == feedback_data.student_id,
        models.AcademicProjectApplication.status == "Selected"
    ).first()

    if not application:
        raise HTTPException(
            status_code=403,
            detail="Only selected participants can submit project feedback"
        )

    existing = db.query(models.AcademicProjectFeedback).filter(
        models.AcademicProjectFeedback.project_id == project_id,
        models.AcademicProjectFeedback.student_id == feedback_data.student_id
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Feedback has already been submitted for this project"
        )

    new_feedback = models.AcademicProjectFeedback(
        project_id=project_id,
        **feedback_data.model_dump()
    )

    db.add(new_feedback)

    try:
        db.commit()
        db.refresh(new_feedback)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Feedback has already been submitted for this project"
        )

    return new_feedback


# GET PROJECT FEEDBACK

@academic_project_router.get(
    "/{project_id}/feedback",
    response_model=list[schemas.AcademicProjectFeedbackResponse]
)
def get_academic_project_feedback(
    project_id: int,
    owner_id: int,
    db: Session = Depends(get_db),
    user: User = coordinator,
):
    if owner_id is not None:
        check_owner(owner_id, user.id)
    project = get_academic_project_or_404(db, project_id)

    verify_project_owner(project, owner_id)

    return db.query(models.AcademicProjectFeedback).filter(
        models.AcademicProjectFeedback.project_id == project_id
    ).order_by(
        models.AcademicProjectFeedback.created_at.desc()
    ).all()


# =====================================================
# MODULE 21 - OVERSEAS EDUCATION & GLOBAL OPPORTUNITIES
# =====================================================

def get_global_opportunity_or_404(db, opportunity_id):
    opportunity = db.query(models.GlobalOpportunity).filter(
        models.GlobalOpportunity.id == opportunity_id
    ).first()

    if not opportunity:
        raise HTTPException(
            status_code=404,
            detail="Overseas education opportunity not found"
        )

    return opportunity


def validate_overseas_url(url):
    if url:
        parsed_url = urlparse(url)

        if parsed_url.scheme not in ["http", "https"] or not parsed_url.netloc:
            raise HTTPException(
                status_code=400,
                detail="Enter a valid HTTP or HTTPS website URL"
            )


# CREATE OPPORTUNITY - PROVIDER

@overseas_router.post(
    "/opportunities",
    response_model=schemas.GlobalOpportunityResponse
)
def create_global_opportunity(
    opportunity_data: schemas.GlobalOpportunityCreate,
    db: Session = Depends(get_db),
    user: User = coordinator,
):
    check_owner(opportunity_data.provider_id, user.id)
    validate_overseas_url(
        opportunity_data.official_application_url
    )

    new_opportunity = models.GlobalOpportunity(
        **opportunity_data.model_dump()
    )

    db.add(new_opportunity)
    db.commit()
    db.refresh(new_opportunity)

    return new_opportunity


# GET OPPORTUNITIES - STUDENT / PROVIDER

@overseas_router.get(
    "/opportunities",
    response_model=list[schemas.GlobalOpportunityResponse]
)
def get_global_opportunities(
    provider_id: Optional[int] = None,
    include_unpublished: bool = False,
    search: Optional[str] = None,
    country: Optional[str] = None,
    course: Optional[str] = None,
    db: Session = Depends(get_db),
    user: User = member,
):
    if provider_id is not None:
        check_owner(provider_id, user.id)
    if include_unpublished:
        include_unpublished = user.role == "TPO"
        provider_id = user.id if include_unpublished else None
    query = db.query(models.GlobalOpportunity)

    if provider_id is not None:
        query = query.filter(
            models.GlobalOpportunity.provider_id == provider_id
        )

    if not include_unpublished:
        query = query.filter(
            models.GlobalOpportunity.is_published == True
        )

    if search:
        search_value = f"%{search}%"

        query = query.filter(
            models.GlobalOpportunity.title.ilike(search_value)
            | models.GlobalOpportunity.university.ilike(search_value)
            | models.GlobalOpportunity.course.ilike(search_value)
        )

    if country:
        query = query.filter(
            models.GlobalOpportunity.country.ilike(f"%{country}%")
        )

    if course:
        query = query.filter(
            models.GlobalOpportunity.course.ilike(f"%{course}%")
        )

    return query.order_by(
        models.GlobalOpportunity.created_at.desc()
    ).all()


# GET ONE OPPORTUNITY

@overseas_router.get(
    "/opportunities/{opportunity_id}",
    response_model=schemas.GlobalOpportunityResponse
)
def get_global_opportunity(
    opportunity_id: int,
    db: Session = Depends(get_db),
    user: User = member,
):
    record = db.get(models.GlobalOpportunity, opportunity_id)
    if record and not record.is_published:
        check_owner(record.provider_id, user.id)
    return get_global_opportunity_or_404(
        db,
        opportunity_id
    )


# DELETE OPPORTUNITY - PROVIDER

@overseas_router.delete(
    "/opportunities/{opportunity_id}"
)
def delete_global_opportunity(
    opportunity_id: int,
    provider_id: int,
    db: Session = Depends(get_db),
    user: User = coordinator,
):
    if provider_id is not None:
        check_owner(provider_id, user.id)
    opportunity = get_global_opportunity_or_404(
        db,
        opportunity_id
    )

    if opportunity.provider_id != provider_id:
        raise HTTPException(
            status_code=403,
            detail="You are not authorized to delete this opportunity"
        )

    db.delete(opportunity)
    db.commit()

    return {
        "message": "Overseas opportunity deleted successfully"
    }


# SUBMIT STUDENT ENQUIRY

@overseas_router.post(
    "/enquiries",
    response_model=schemas.StudentEnquiryResponse
)
def create_student_enquiry(
    enquiry_data: schemas.StudentEnquiryCreate,
    db: Session = Depends(get_db),
    user: User = student,
):
    check_owner(enquiry_data.student_id, user.id)
    get_global_opportunity_or_404(
        db,
        enquiry_data.opportunity_id
    )

    new_enquiry = models.StudentEnquiry(
        **enquiry_data.model_dump()
    )

    db.add(new_enquiry)
    db.commit()
    db.refresh(new_enquiry)

    return new_enquiry


# GET ENQUIRIES - PROVIDER / STUDENT

@overseas_router.get(
    "/enquiries",
    response_model=list[schemas.StudentEnquiryResponse]
)
def get_student_enquiries(
    provider_id: Optional[int] = None,
    student_id: Optional[int] = None,
    db: Session = Depends(get_db),
    user: User = member,
):
    if provider_id is not None:
        check_owner(provider_id, user.id)
    if student_id is not None:
        check_owner(student_id, user.id)
    provider_id, student_id = (user.id, None) if user.role == "TPO" else (None, user.id)
    if provider_id is None and student_id is None:
        raise HTTPException(
            status_code=400,
            detail="Provide either provider_id or student_id"
        )

    query = db.query(models.StudentEnquiry)

    if provider_id is not None:
        query = query.join(
            models.GlobalOpportunity,
            models.StudentEnquiry.opportunity_id
            == models.GlobalOpportunity.id
        ).filter(
            models.GlobalOpportunity.provider_id == provider_id
        )

    if student_id is not None:
        query = query.filter(
            models.StudentEnquiry.student_id == student_id
        )

    return query.order_by(
        models.StudentEnquiry.created_at.desc()
    ).all()


# SUBMIT COUNSELLING REQUEST - STUDENT

@overseas_router.post(
    "/counselling-requests",
    response_model=schemas.CounsellingRequestResponse
)
def create_counselling_request(
    request_data: schemas.CounsellingRequestCreate,
    db: Session = Depends(get_db),
    user: User = student,
):
    check_owner(request_data.student_id, user.id)
    if not user.college_id:
        raise HTTPException(403, "College membership required")
    new_request = models.CounsellingRequest(
        college_id=user.college_id, **request_data.model_dump()
    )

    db.add(new_request)
    db.commit()
    db.refresh(new_request)

    return new_request


# GET COUNSELLING REQUESTS - PROVIDER

@overseas_router.get(
    "/counselling-requests",
    response_model=list[schemas.CounsellingRequestResponse]
)
def get_counselling_requests(
    db: Session = Depends(get_db),
    user: User = member,
):
    if not user.college_id:
        raise HTTPException(403, "College membership required")
    query = db.query(models.CounsellingRequest)
    if user.role == "STUDENT":
        query = query.filter_by(student_id=user.id)
    else:
        query = query.filter_by(college_id=user.college_id)
    return query.order_by(
        models.CounsellingRequest.created_at.desc()
    ).all()


# PROVIDER REPLY TO STUDENT ENQUIRY

@overseas_router.patch(
    "/enquiries/{enquiry_id}/reply",
    response_model=schemas.StudentEnquiryResponse
)
def reply_to_student_enquiry(
    enquiry_id: int,
    provider_id: int,
    update_data: dict,
    db: Session = Depends(get_db),
    user: User = coordinator,
):
    if provider_id is not None:
        check_owner(provider_id, user.id)
    enquiry = db.query(models.StudentEnquiry).filter(
        models.StudentEnquiry.id == enquiry_id
    ).first()

    if not enquiry:
        raise HTTPException(
            status_code=404,
            detail="Enquiry not found"
        )

    opportunity = get_global_opportunity_or_404(
        db,
        enquiry.opportunity_id
    )

    if opportunity.provider_id != provider_id:
        raise HTTPException(
            status_code=403,
            detail="You are not authorized to reply to this enquiry"
        )

    reply = update_data.get("provider_response")
    status = update_data.get("status", "Responded")

    if not isinstance(reply, str) or not reply.strip():
        raise HTTPException(
            status_code=400,
            detail="Provider reply cannot be empty"
        )

    if status not in ["Pending", "Responded"]:
        raise HTTPException(
            status_code=400,
            detail="Invalid enquiry status"
        )

    enquiry.provider_response = reply.strip()
    enquiry.status = status

    db.commit()
    db.refresh(enquiry)

    return enquiry


# PROVIDER UPDATE COUNSELLING REQUEST

@overseas_router.patch(
    "/counselling-requests/{request_id}",
    response_model=schemas.CounsellingRequestResponse
)
def update_counselling_request(
    request_id: int,
    update_data: dict,
    db: Session = Depends(get_db),
    user: User = coordinator,
):
    if not user.college_id:
        raise HTTPException(403, "College membership required")
    counselling = db.query(models.CounsellingRequest).filter(
        models.CounsellingRequest.college_id == user.college_id,
        models.CounsellingRequest.id == request_id
    ).first()

    if not counselling:
        raise HTTPException(
            status_code=404,
            detail="Counselling request not found"
        )

    allowed_statuses = [
        "Pending",
        "Approved",
        "Completed",
        "Rejected"
    ]

    notes = update_data.get("counsellor_notes")
    status = update_data.get("status")

    if notes is not None:
        if not isinstance(notes, str):
            raise HTTPException(
                status_code=400,
                detail="Counsellor notes must be text"
            )

        counselling.counsellor_notes = notes.strip()

    if status is not None:
        if status not in allowed_statuses:
            raise HTTPException(
                status_code=400,
                detail="Invalid counselling status"
            )

        counselling.status = status

    if notes is None and status is None:
        raise HTTPException(
            status_code=400,
            detail="Provide counselling notes or a status"
        )

    db.commit()
    db.refresh(counselling)

    return counselling