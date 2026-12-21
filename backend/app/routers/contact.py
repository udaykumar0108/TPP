from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict, EmailStr, Field, model_validator
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.contact import ContactSubmission

router = APIRouter(tags=["contact"])


class ContactRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid", str_max_length=200)

    role: Literal["employer", "college", "other"]
    fname: str = Field(min_length=1, max_length=100)
    lname: str = Field(min_length=1, max_length=100)
    email: EmailStr
    phone: str = Field(default="", max_length=40)
    company: str = ""
    industry: str = ""
    contactTime: str = ""
    college: str = ""
    instType: str = ""
    batchSize: str = ""
    tpoRole: str = ""
    prefContact: str = ""
    message: str = Field(default="", max_length=4000)

    @model_validator(mode="after")
    def require_organization(self):
        if self.role == "employer" and not self.company:
            raise ValueError("Company name is required")
        if self.role == "college" and not self.college:
            raise ValueError("College name is required")
        return self


@router.post("/api/contact", status_code=201)
def submit_contact(data: ContactRequest, db: Session = Depends(get_db)):
    fields = {
        "employer": {"company", "industry", "contactTime"},
        "college": {"college", "instType", "batchSize", "tpoRole"},
        "other": {"prefContact"},
    }
    db.add(ContactSubmission(
        role=data.role,
        name=f"{data.fname} {data.lname}",
        email=data.email,
        phone=data.phone or None,
        details=data.model_dump(include=fields[data.role], exclude_defaults=True),
        message=data.message or None,
    ))
    db.commit()
    return {"received": True}

