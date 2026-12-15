from pydantic import BaseModel, Field


class OrganizationRejectRequest(BaseModel):
    reason: str = Field(
        min_length=5,
        max_length=1000
    )


class OrganizationCorrectionRequest(BaseModel):
    notes: str = Field(
        min_length=5,
        max_length=2000
    )


class OrganizationDecisionResponse(BaseModel):
    message: str
    organization_id: int
    status: str

class AdminProfileUpdateRequest(BaseModel):
    full_name: str | None = Field(
        default=None,
        min_length=2,
        max_length=150
    )
    phone: str | None = Field(
        default=None,
        max_length=20
    )


class AdminChangePasswordRequest(BaseModel):
    current_password: str = Field(
        min_length=1,
        max_length=128
    )
    new_password: str = Field(
        min_length=8,
        max_length=128
    )

class StudentStatusUpdateRequest(BaseModel):
    account_status: str = Field(
        min_length=1,
        max_length=30
    )

class PlatformSettingsUpdateRequest(BaseModel):
    # General settings
    platform_name: str | None = Field(default=None, min_length=2, max_length=150)
    support_email: str | None = Field(default=None, max_length=255)
    support_phone: str | None = Field(default=None, max_length=20)
    website_url: str | None = Field(default=None, max_length=255)

    # Registration settings
    student_registration_enabled: bool | None = None
    tpo_registration_enabled: bool | None = None
    hr_registration_enabled: bool | None = None

    # Verification and approval
    require_email_verification: bool | None = None
    require_student_approval: bool | None = None
    require_tpo_hr_approval: bool | None = None

    # Security settings
    minimum_password_length: int | None = Field(default=None, ge=8, le=128)
    access_token_expiry_minutes: int | None = Field(default=None, ge=5, le=1440)
    refresh_token_expiry_days: int | None = Field(default=None, ge=1, le=90)

    # Notification settings
    email_notifications_enabled: bool | None = None
    in_app_notifications_enabled: bool | None = None

    # Maintenance settings
    maintenance_mode: bool | None = None
    maintenance_message: str | None = Field(default=None, max_length=2000)
