import re

from fastapi import HTTPException
from sqlalchemy import func, or_, text
from sqlalchemy.orm import Session

from backend.models import College
from backend.schemas import CollegeCreate


def _normalize(value: str | None) -> str | None:
    if not value:
        return None
    return re.sub(r"\s+", " ", value).strip().lower() or None


def ensure_unique_college_identity(
    db: Session,
    college_data: CollegeCreate,
    *,
    exclude_college_id: int | None = None,
) -> None:
    """Reject matching name/location, college-code, or institution-email identities."""
    name = _normalize(college_data.college_name)
    city = _normalize(college_data.city)
    state = _normalize(college_data.state)
    code = _normalize(college_data.college_code)
    email = _normalize(str(college_data.institution_email) if college_data.institution_email else None)

    identities = [f"name-location:{name}|{city}|{state}"]
    if code:
        identities.append(f"college-code:{code}")
    if email:
        identities.append(f"institution-email:{email}")

    for identity in sorted(identities):
        db.execute(
            text("SELECT pg_advisory_xact_lock(hashtextextended(:identity, 0))"),
            {"identity": identity},
        )

    normalized_name = func.lower(
        func.regexp_replace(func.trim(College.college_name), r"\s+", " ", "g")
    )
    normalized_city = func.lower(
        func.regexp_replace(func.trim(College.city), r"\s+", " ", "g")
    )
    normalized_state = func.lower(
        func.regexp_replace(func.trim(College.state), r"\s+", " ", "g")
    )
    normalized_code = func.lower(
        func.regexp_replace(func.trim(College.college_code), r"\s+", " ", "g")
    )
    conditions = [
        (normalized_name == name)
        & (normalized_city == city)
        & (normalized_state == state)
    ]
    if code:
        conditions.append(normalized_code == code)
    if email:
        conditions.append(func.lower(func.trim(College.institution_email)) == email)

    query = db.query(College.id).filter(or_(*conditions))
    if exclude_college_id is not None:
        query = query.filter(College.id != exclude_college_id)
    if query.first() is not None:
        raise HTTPException(
            status_code=409,
            detail=(
                "A college with a matching normalized name and location, "
                "college code, or institution email already exists"
            ),
        )
