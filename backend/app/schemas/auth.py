
from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    field_validator
)
from pydantic.alias_generators import to_camel

from app.models.user import UserRole


# Common Registration
class BaseRegisterRequest(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    full_name: str = Field(
        min_length=2,
        max_length=150
    )

    email: EmailStr

    phone: str | None = Field(
        default=None,
        max_length=20
    )

    password: str = Field(
        min_length=8,
        max_length=128
    )

    @field_validator("full_name")
    @classmethod
    def validate_full_name(cls, value):
        value = value.strip()

        if len(value) < 2:
            raise ValueError(
                "Full name must contain at least 2 characters"
            )

        return value

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, value):
        if value is None:
            return value

        value = value.strip()

        if not value:
            return None

        if not value.replace("+", "").isdigit():
            raise ValueError("Enter a valid phone number")

        if len(value.replace("+", "")) < 7:
            raise ValueError("Phone number is too short")

        return value

    @field_validator("password")
    @classmethod
    def validate_password(cls, value):

        if not any(char.isupper() for char in value):
            raise ValueError(
                "Password must contain an uppercase letter"
            )

        if not any(char.islower() for char in value):
            raise ValueError(
                "Password must contain a lowercase letter"
            )

        if not any(char.isdigit() for char in value):
            raise ValueError(
                "Password must contain a number"
            )

        if not any(not char.isalnum() for char in value):
            raise ValueError(
                "Password must contain a special character"
            )

        return value


# TPO Registration
class TPORegisterRequest(BaseRegisterRequest):

    phone: str = Field(
        min_length=7,
        max_length=20
    )

    college_name: str = Field(
        min_length=2,
        max_length=255
    )

    college_type: str = Field(
        min_length=2,
        max_length=100
    )

    website: str | None = Field(default=None, max_length=255)

    college_code: str | None = Field(
        default=None,
        max_length=50
    )

    university_name: str = Field(
        min_length=2,
        max_length=255
    )

    address: str = Field(
        min_length=5,
        max_length=500
    )

    city: str = Field(
        min_length=2,
        max_length=100
    )

    state: str = Field(
        min_length=2,
        max_length=100
    )

    designation: str = Field(
        min_length=2,
        max_length=150
    )

    departments: list[str] = Field(
        min_length=1
    )

    graduation_years: list[int] = Field(
        min_length=1
    )

    placement_office_email: EmailStr

    placement_office_phone: str = Field(
        min_length=7,
        max_length=20
    )

    @field_validator(
        "college_name",
        "college_type",
        "university_name",
        "address",
        "city",
        "state",
        "designation"
    )
    @classmethod
    def validate_tpo_text_fields(cls, value):
        value = value.strip()

        if not value:
            raise ValueError("This field cannot be empty")

        return value

    @field_validator("website")
    @classmethod
    def validate_website(cls, value):
        if value is None:
            return None

        value = value.strip()
        return value or None

    @field_validator("college_code")
    @classmethod
    def validate_college_code(cls, value):
        if value is None:
            return None

        value = value.strip().upper()
        return value or None

    @field_validator("departments")
    @classmethod
    def validate_departments(cls, value):
        cleaned = [item.strip() for item in value if item.strip()]

        if not cleaned:
            raise ValueError("At least one department is required")

        return cleaned

    @field_validator("graduation_years")
    @classmethod
    def validate_graduation_years(cls, value):
        if any(year < 2000 or year > 2100 for year in value):
            raise ValueError("Graduation years must be between 2000 and 2100")

        return sorted(set(value))


# HR Registration
class HRRegisterRequest(BaseRegisterRequest):

    phone: str = Field(
        min_length=7,
        max_length=20
    )

    company_name: str = Field(
        min_length=2,
        max_length=255
    )

    website: str = Field(
        min_length=5,
        max_length=255
    )

    industry: str = Field(
        min_length=2,
        max_length=150
    )

    company_size: str | None = Field(
        default=None,
        max_length=100
    )

    headquarters: str = Field(
        min_length=2,
        max_length=255
    )

    country: str = Field(
        min_length=2,
        max_length=100
    )

    designation: str = Field(
        min_length=2,
        max_length=150
    )

    recruitment_email: EmailStr

    @field_validator(
        "company_name",
        "website",
        "industry",
        "headquarters",
        "country",
        "designation"
    )
    @classmethod
    def validate_hr_fields(cls, value):
        value = value.strip()

        if not value:
            raise ValueError("This field cannot be empty")

        return value


class HRRegistrationCompany(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    company_name: str = Field(min_length=2, max_length=255)
    website: str = Field(min_length=5, max_length=255)
    industry: str = Field(min_length=2, max_length=150)
    company_size: str | None = Field(default=None, max_length=100)
    headquarters: str = Field(min_length=2, max_length=255)
    country: str = Field(min_length=2, max_length=100)
    recruitment_email: EmailStr

    @field_validator("company_name", "website", "industry", "headquarters", "country")
    @classmethod
    def validate_company_fields(cls, value):
        value = value.strip()
        if not value:
            raise ValueError("This field cannot be empty")
        return value


class HRRegistrationRequest(BaseRegisterRequest):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    phone: str = Field(min_length=7, max_length=20)
    designation: str = Field(min_length=2, max_length=150)
    company: HRRegistrationCompany

    @field_validator("designation")
    @classmethod
    def validate_designation(cls, value):
        value = value.strip()
        if not value:
            raise ValueError("Designation cannot be empty")
        return value


# Student Registration
class StudentRegisterRequest(BaseRegisterRequest):

    college_id: int = Field(gt=0)

    roll_number: str | None = Field(
        default=None,
        max_length=50
    )

    degree: str = Field(
        min_length=2,
        max_length=150
    )

    branch: str = Field(
        min_length=2,
        max_length=150
    )

    graduation_year: int = Field(
        ge=2000,
        le=2100
    )

    @field_validator("roll_number")
    @classmethod
    def validate_roll_number(cls, value):
        if value is None:
            return None

        value = value.strip().upper()
        return value or None

    @field_validator("degree", "branch")
    @classmethod
    def validate_student_fields(cls, value):
        value = value.strip()

        if not value:
            raise ValueError("This field cannot be empty")

        return value


# Login Request
class LoginRequest(BaseModel):
    email: str
    password: str


# Login Response
class LoginResponse(BaseModel):

    access_token: str

    token_type: str = "bearer"

    role: UserRole

    full_name: str


# Login Response
class TokenResponse(BaseModel):

    access_token: str

    refresh_token: str

    token_type: str = "bearer"

    user_id: int

    role: UserRole


# Email Verification
class VerifyEmailRequest(BaseModel):

    token: str = Field(
        min_length=1,
        max_length=256
    )


# Resend Verification Email
class ResendVerificationRequest(BaseModel):

    email: EmailStr


# Forgot Password
class ForgotPasswordRequest(BaseModel):

    email: EmailStr


# Reset Password
class ResetPasswordRequest(BaseModel):

    token: str = Field(
        min_length=1,
        max_length=256
    )

    new_password: str = Field(
        min_length=8,
        max_length=128
    )

    @field_validator("new_password")
    @classmethod
    def validate_password(cls, value):

        if not any(char.isupper() for char in value):
            raise ValueError(
                "Password must contain an uppercase letter"
            )

        if not any(char.islower() for char in value):
            raise ValueError(
                "Password must contain a lowercase letter"
            )

        if not any(char.isdigit() for char in value):
            raise ValueError(
                "Password must contain a number"
            )

        if not any(not char.isalnum() for char in value):
            raise ValueError(
                "Password must contain a special character"
            )

        return value


# Refresh Token Request
class RefreshRequest(BaseModel):

    refresh_token: str = Field(
        min_length=1
    )


# Logout Request
class LogoutRequest(BaseModel):

    refresh_token: str = Field(
        min_length=1
    )
