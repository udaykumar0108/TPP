from datetime import date, datetime, timezone

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models import Notification, NotificationPreference, User
from app.models import (
    Application, Internship, InternshipApplication, Interview, Job, JobStatus,
    LiveProject, ProjectApplication, Student, Company, College, Connection,
    Opportunity, Participation, PlatformSetting, Provider, ProviderOpportunity,
    TPOProfile, ProjectTask, ProjectTeamMember, ProjectDeliverable,
)


def _enabled(db):
    return db.query(PlatformSetting.in_app_notifications_enabled).filter_by(id=1).scalar() is not False


def _label(status):
    return getattr(status, "value", status).replace("_", " ").title()


def sync_user_notifications(db: Session, user: User) -> None:
    """Resolve ownership from the authenticated account before adding dashboard alerts."""
    if not user.is_active or not _enabled(db):
        return
    # Serialize concurrent refreshes from multiple browser tabs for this recipient.
    db.query(User.id).filter_by(id=user.id).with_for_update().one()
    disabled = {key for key, in db.query(NotificationPreference.notification_type)
                .filter_by(user_id=user.id, enabled=False)}
    latest = {}
    for kind, record_id, message in db.query(
        Notification.notification_type, Notification.link_id, Notification.message
    ).filter_by(recipient_id=user.id).order_by(Notification.id):
        latest[kind, record_id] = message

    def add(kind, entity, record_id, title, message):
        key = (kind, record_id)
        if kind in disabled or latest.get(key) == message:
            return
        latest[key] = message
        db.add(Notification(recipient_id=user.id, notification_type=kind, link_type=entity,
                            link_id=record_id, title=title, message=message))

    if user.role in ("ADMIN", "PLATFORM_ADMIN"):
        for model, name, entity in (
            (College, College.college_name, "college"),
            (Company, Company.company_name, "company"),
            (Provider, Provider.organization_name, "provider"),
        ):
            for row_id, org, status in db.query(model.id, name, model.status):
                add(f"{entity.upper()}_REVIEW", "admin_" + entity, row_id,
                    f"{entity.title()} review", f"{org} — {_label(status)}")
        for uid, role, status in db.query(User.id, User.role, User.account_status).filter(User.id != user.id):
            add("USER_ACCOUNT", "admin_user", uid, "Account activity",
                f"{_label(role)} account #{uid} — {_label(status)}")
    elif user.role == "PROVIDER" and user.provider_id:
        provider = user.provider
        add("PROVIDER_VERIFICATION", "verification", provider.id, "Provider verification",
            f"{provider.organization_name} — {_label(provider.status)}")
        for listing in db.query(ProviderOpportunity).filter_by(provider_id=provider.id):
            add("PROVIDER_LISTING", "provider_listing", listing.id, "Opportunity status",
                f"{listing.title} — {listing.status}")
        for part, title in db.query(Participation, ProviderOpportunity.title).join(
            ProviderOpportunity, ProviderOpportunity.id == Participation.opportunity_id
        ).filter(ProviderOpportunity.provider_id == provider.id):
            if ("PARTICIPATION_CREATED", part.id) not in latest and part.status != "CANCELLED":
                add("PARTICIPATION_CREATED", "participation", part.id, "New registration",
                    f"A student registered for {title}.")
            if part.status not in ("REGISTERED", "PENDING", "CANCELLED") or part.attendance:
                add("PROVIDER_PARTICIPANT", "participation", part.id, "Participant update",
                    f"{title} — registration #{part.id}: {_label(part.status)} "
                    f"({_label(part.attendance) if part.attendance else 'attendance pending'})")
    elif user.role in ("HR", "TPO"):
        _recruitment(db, user, add)
        for delivery, title in db.query(ProjectDeliverable, LiveProject.title).join(
            LiveProject, LiveProject.id == ProjectDeliverable.project_id
        ).filter(LiveProject.owner_user_id == user.id):
            add("PROJECT_SUBMISSION", "live_project", delivery.id, "Project submission",
                f"{title} — {delivery.title} ({delivery.status})")
    elif user.role == "STUDENT":
        _student(db, user, add)


def _recruitment(db, user, add):
    hr = user.role == "HR"
    org_id = user.company_id if hr else user.college_id
    if not org_id:
        return
    org = db.get(Company if hr else College, org_id)
    if not org:
        return
    add("ORGANIZATION_STATUS", "hr_profile" if hr else "college_profile", org_id,
        "Organization verification", f"{org.company_name if hr else org.college_name} — {_label(org.status)}")
    for connection, name in db.query(Connection, College.college_name if hr else Company.company_name).join(
        College if hr else Company,
        College.id == Connection.college_id if hr else Company.id == Connection.company_id,
    ).filter((Connection.company_id if hr else Connection.college_id) == org_id):
        add("CONNECTION_STATUS", "hr_connection" if hr else "tpo_connection", connection.id,
            "Campus connection", f"{name} — {_label(connection.status)}")
    if hr:
        for job in db.query(Job).filter_by(company_id=org_id):
            add("HR_JOB", "hr_job", job.id, "Job status", f"{job.title} — {_label(job.status)}")
        for item in db.query(Internship).filter_by(company_id=org_id):
            add("HR_INTERNSHIP", "hr_internship", item.id, "Internship status",
                f"{item.title} — {_label(item.status)}")
    else:
        for sid, name in db.query(Student.id, Student.full_name).filter_by(college_id=org_id):
            add("COLLEGE_STUDENT", "college_student", sid, "Student on roster", name)
        for part, title in db.query(Participation, Opportunity.title).join(
            Opportunity, Opportunity.id == Participation.opportunity_id
        ).filter(Opportunity.provider_id == user.id):
            add("EVENT_REGISTRATION", "college_event", part.id, "Event registration",
                f"{title} — registration #{part.id} ({_label(part.status)})")
    for model, listing, fk, key in (
        (Application, Job, Application.job_id, "job"),
        (InternshipApplication, Internship, InternshipApplication.internship_id, "internship"),
    ):
        rows = db.query(model, listing.title, Student.full_name).join(
            listing, listing.id == fk
        ).join(Student, Student.id == model.student_id).filter(
            (listing.company_id if hr else Student.college_id) == org_id
        )
        for row, title, name in rows:
            add(f"{user.role.value}_{key.upper()}_APPLICATION",
                "hr_" + key + "_application" if hr else "college_placement", row.id,
                f"{key.title()} application", f"{name} — {title} ({_label(row.status)})")
    for interview, title, name in db.query(Interview, Job.title, Student.full_name).join(
        Application, Interview.application_id == Application.id
    ).join(Job, Job.id == Application.job_id).join(Student, Student.id == Application.student_id).filter(
        (Job.company_id if hr else Student.college_id) == org_id
    ):
        add("RECRUITMENT_INTERVIEW", "hr_job_application" if hr else "college_interview", interview.id,
            "Interview update", f"{name} — {title}, {interview.round_name} "
            f"({interview.starts_at:%d %b %Y %H:%M}, {_label(interview.status)})")


def _student(db, user, add):
    college = user.college_id
    roster = db.query(Student).filter(func.lower(Student.email) == user.email.lower())
    if college is not None:
        roster = roster.filter(Student.college_id == college)
    matches = roster.limit(2).all()
    student = matches[0] if len(matches) == 1 else None
    if college is None and student:
        college = student.college_id
    today = date.today()
    for event in db.query(Opportunity).join(TPOProfile, TPOProfile.user_id == Opportunity.provider_id).filter(
        TPOProfile.college_id == college, Opportunity.is_published.is_(True),
        Opportunity.opportunity_type == "EVENT", Opportunity.starts_at >= datetime.now(timezone.utc),
    ):
        add("COLLEGE_EVENT", "student_event", event.id, "College event", event.title)
    for part, listing in db.query(Participation, ProviderOpportunity).join(
        ProviderOpportunity, ProviderOpportunity.id == Participation.opportunity_id
    ).filter(Participation.student_id == user.id):
        add("TRAINING_STATUS", "training", part.id, "Training registration",
            f"{listing.title} — {_label(part.status)}" +
            (f" ({_label(part.attendance)})" if part.attendance else ""))
    for task in db.query(ProjectTask).join(ProjectTeamMember, (
        (ProjectTeamMember.project_id == ProjectTask.project_id) &
        (ProjectTeamMember.student_id == ProjectTask.assigned_to_student_id)
    )).filter(ProjectTeamMember.student_user_id == user.id):
        add("PROJECT_TASK", "live_project", task.id, "Project task", f"{task.title} — {task.status}")
    for item in db.query(ProjectDeliverable).filter_by(submitted_by_user_id=user.id):
        add("PROJECT_REVIEW", "live_project", item.id, "Project deliverable", f"{item.title} — {item.status}")
    for job in db.query(Job).filter(Job.status == JobStatus.OPEN,
                                    Job.application_deadline > datetime.now(timezone.utc)):
        if job.visibility != "Public" and (college is None or
                str(college) not in {str(c) for c in job.target_colleges or []}):
            continue
        add("JOB_PUBLISHED", "job", job.id, "Job opening",
            f"{job.title} at {job.company_name or 'a recruiter'} is open for applications.")
    for item in db.query(Internship).filter(Internship.status == "OPEN",
                                            Internship.application_deadline >= today):
        add("INTERNSHIP_PUBLISHED", "internship", item.id, "Internship opening",
            f"{item.title} at {item.organization} is open for applications.")
    for project in db.query(LiveProject).filter(
        LiveProject.status.in_(["Published", "In Progress"]),
        (LiveProject.college_id.is_(None)) | (LiveProject.college_id == college),
        (LiveProject.deadline.is_(None)) | (LiveProject.deadline >= today),
    ):
        add("PROJECT_PUBLISHED", "live_project", project.id, "Live industry project",
            f"{project.title} is accepting applications.")
    for application, title in db.query(ProjectApplication, LiveProject.title).join(
        LiveProject, LiveProject.id == ProjectApplication.project_id
    ).filter(ProjectApplication.student_user_id == user.id):
        add("PROJECT_APPLICATION", "project_application", application.id,
            "Project application", f"{title} — {application.status}")
    if not student:
        return
    for application, title in db.query(Application, Job.title).join(
        Job, Job.id == Application.job_id
    ).filter(Application.student_id == student.id):
        add("JOB_APPLICATION", "job_application", application.id, "Job application",
            f"{title} — {application.status.replace('_', ' ').title()}")
    for application, title in db.query(InternshipApplication, Internship.title).join(
        Internship, Internship.id == InternshipApplication.internship_id
    ).filter(InternshipApplication.student_id == student.id):
        add("INTERNSHIP_APPLICATION", "internship_application", application.id,
            "Internship application", f"{title} — {application.status.replace('_', ' ').title()}")
    for interview, title in db.query(Interview, Job.title).join(
        Application, Application.id == Interview.application_id
    ).join(Job, Job.id == Application.job_id).filter(Application.student_id == student.id):
        add("INTERVIEW", "interview", interview.id, "Interview update",
            f"{title} — {interview.round_name}, {interview.starts_at:%d %b %Y %H:%M} ({interview.status})")


def notify(
    db: Session,
    recipient_id: int,
    title: str,
    message: str,
    notification_type: str,
    link_type: str | None = None,
    link_id: int | None = None,
) -> None:
    if not _enabled(db):
        return
    preference = (
        db.query(NotificationPreference.enabled)
        .filter_by(user_id=recipient_id, notification_type=notification_type)
        .first()
    )
    if preference is not None and not preference[0]:
        return
    db.add(
        Notification(
            recipient_id=recipient_id,
            title=title,
            message=message,
            notification_type=notification_type,
            link_type=link_type,
            link_id=link_id,
        )
    )


def notify_students(
    db: Session,
    title: str,
    message: str,
    notification_type: str,
    link_id: int,
) -> None:
    for (student_id,) in db.query(User.id).filter(
        User.role == "STUDENT",
        User.is_active.is_(True),
    ).all():
        notify(
            db,
            student_id,
            title,
            message,
            notification_type,
            "opportunity",
            link_id,
        )
