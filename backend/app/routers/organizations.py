from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.auth import require_roles
from app.database import get_db
from app.models import (
    College,
    CollegeProfileDetails,
    CollegeStatus,
    Company,
    CompanyStatus,
    Connection,
    HRProfile,
    Role,
    TPOProfile,
    User,
)


router = APIRouter(prefix="/api/organizations", tags=["Organization directory"])
Db = Annotated[Session, Depends(get_db)]
DirectoryUser = Annotated[User, Depends(require_roles(Role.HR, Role.TPO))]


def _college_verification_status(college: College) -> str:
    if college.status == CollegeStatus.APPROVED:
        return "Verified"
    if college.status == CollegeStatus.REJECTED:
        return "Rejected"
    return "Pending"


def _company_connection(db: Session, company_id: int, college_id: int | None):
    if college_id is None:
        return None
    return (
        db.query(Connection)
        .filter(
            Connection.company_id == company_id,
            Connection.college_id == college_id,
        )
        .order_by(Connection.requested_at.desc(), Connection.id.desc())
        .first()
    )


def _company_response(
    db: Session, company: Company, college_id: int | None
) -> dict[str, object]:
    connection = _company_connection(db, company.id, college_id)
    hr_profile = db.query(HRProfile).filter_by(company_id=company.id).first()
    return {
        "id": company.id,
        "companyName": company.company_name,
        "website": company.website,
        "industry": company.industry,
        "recruitmentEmail": hr_profile.recruitment_email if hr_profile else "",
        "companySize": company.company_size,
        "headquarters": company.headquarters,
        "country": company.country,
        "status": company.status.value,
        "connectionId": connection.id if connection else None,
        "connectionStatus": connection.status.value if connection else None,
    }


def _college_response(
    db: Session, college: College, company_id: int | None
) -> dict[str, object]:
    connection = _company_connection(db, company_id, college.id) if company_id else None
    details = db.get(CollegeProfileDetails, college.id)
    return {
        "id": college.id,
        "collegeName": college.college_name,
        "collegeCode": college.college_code,
        "institutionEmail": details.institution_email if details else None,
        "website": college.website,
        "collegeType": college.college_type,
        "university": college.university_name,
        "address": college.address,
        "city": college.city,
        "state": college.state,
        "departments": ", ".join(college.departments or []),
        "graduationYears": ", ".join(
            str(year) for year in (college.graduation_years or [])
        ),
        "placementContact": details.placement_contact if details else None,
        "placementEmail": college.placement_office_email,
        "placementPhone": college.placement_office_phone,
        "organizationVerificationStatus": _college_verification_status(college),
        "connectionId": connection.id if connection else None,
        "connectionStatus": connection.status.value if connection else None,
    }


def _hr_company_id(db: Session, user: User) -> int:
    profile = db.query(HRProfile).filter_by(user_id=user.id).first()
    if profile is None:
        raise HTTPException(status_code=403, detail="HR account has no assigned company")
    return profile.company_id


def _directory_college_id(db: Session, user: User) -> int | None:
    if user.role == Role.TPO.value:
        profile = db.query(TPOProfile).filter_by(user_id=user.id).first()
        if profile is None:
            raise HTTPException(status_code=403, detail="TPO account has no assigned college")
        return profile.college_id
    return None


@router.get("/companies")
def list_verified_companies(
    db: Db,
    user: DirectoryUser,
    search: str | None = Query(default=None, max_length=150),
    industry: str | None = Query(default=None, max_length=150),
    country: str | None = Query(default=None, max_length=100),
) -> list[dict[str, object]]:
    college_id = _directory_college_id(db, user)
    query = db.query(Company).filter(Company.status == CompanyStatus.APPROVED)
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Company.company_name.ilike(term),
                Company.industry.ilike(term),
                Company.headquarters.ilike(term),
            )
        )
    if industry:
        query = query.filter(func.lower(Company.industry) == industry.strip().lower())
    if country:
        query = query.filter(func.lower(Company.country) == country.strip().lower())
    companies = query.order_by(Company.company_name.asc()).all()
    return [_company_response(db, company, college_id) for company in companies]


@router.get("/companies/{company_id}")
def get_verified_company(
    company_id: int, db: Db, user: DirectoryUser
) -> dict[str, object]:
    college_id = _directory_college_id(db, user)
    company = (
        db.query(Company)
        .filter(
            Company.id == company_id,
            Company.status == CompanyStatus.APPROVED,
        )
        .first()
    )
    if company is None:
        raise HTTPException(status_code=404, detail="Verified company not found")
    return _company_response(db, company, college_id)


@router.get("/colleges")
def list_verified_colleges(
    db: Db,
    user: DirectoryUser,
    search: str | None = Query(default=None, max_length=150),
    city: str | None = Query(default=None, max_length=100),
    state: str | None = Query(default=None, max_length=100),
    college_type: str | None = Query(default=None, alias="collegeType", max_length=100),
    department: str | None = Query(default=None, max_length=150),
    graduation_year: str | None = Query(default=None, alias="graduationYear", max_length=20),
) -> list[dict[str, object]]:
    company_id = _hr_company_id(db, user) if user.role == Role.HR.value else None
    query = db.query(College).filter(College.status == CollegeStatus.APPROVED)
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                College.college_name.ilike(term),
                College.college_code.ilike(term),
                College.city.ilike(term),
                College.state.ilike(term),
            )
        )
    if city:
        query = query.filter(func.lower(College.city) == city.strip().lower())
    if state:
        query = query.filter(func.lower(College.state) == state.strip().lower())
    if college_type:
        query = query.filter(func.lower(College.college_type) == college_type.strip().lower())
    colleges = query.order_by(College.college_name.asc()).all()
    results = []
    for college in colleges:
        if department and not any(
            item.casefold() == department.strip().casefold()
            for item in (college.departments or [])
        ):
            continue
        if graduation_year and graduation_year not in {
            str(year) for year in (college.graduation_years or [])
        }:
            continue
        results.append(_college_response(db, college, company_id))
    return results


@router.get("/colleges/{college_id}")
def get_verified_college(
    college_id: int, db: Db, user: DirectoryUser
) -> dict[str, object]:
    company_id = _hr_company_id(db, user) if user.role == Role.HR.value else None
    college = (
        db.query(College)
        .filter(
            College.id == college_id,
            College.status == CollegeStatus.APPROVED,
        )
        .first()
    )
    if college is None:
        raise HTTPException(status_code=404, detail="Verified college not found")
    return _college_response(db, college, company_id)
