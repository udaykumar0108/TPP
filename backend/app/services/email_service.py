
import smtplib

from email.message import EmailMessage

from fastapi import HTTPException, status

from app.core.config import settings
from app.db.session import SessionLocal
from app.models.platform_setting import PlatformSetting


def is_email_notification_enabled():
    """Read the platform-wide email notification setting."""

    db = SessionLocal()

    try:
        platform_settings = db.query(
            PlatformSetting
        ).filter(
            PlatformSetting.id == 1
        ).first()

        # If settings have not been initialized, use the model default.
        if not platform_settings:
            return True

        return platform_settings.email_notifications_enabled

    except Exception as exc:
        print(f"Unable to read email notification setting: {exc}")

        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to verify email notification settings"
        )

    finally:
        db.close()


def send_email(
    recipient_email: str,
    subject: str,
    body: str
):
    # Respect the platform-wide email notification setting.
    if not is_email_notification_enabled():
        print(
            f"Email skipped because platform email notifications "
            f"are disabled. Recipient: {recipient_email}"
        )

        return {
            "message": "Email notifications are disabled"
        }

    if not all([
        settings.SMTP_HOST,
        settings.SMTP_USER,
        settings.SMTP_PASSWORD,
        settings.SMTP_FROM_EMAIL
    ]):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Email service is not configured"
        )

    message = EmailMessage()

    message["Subject"] = subject
    message["From"] = settings.SMTP_FROM_EMAIL
    message["To"] = recipient_email

    message.set_content(body)

    try:
        with smtplib.SMTP(
            settings.SMTP_HOST,
            settings.SMTP_PORT,
            timeout=20
        ) as server:

            server.starttls()

            server.login(
                settings.SMTP_USER,
                settings.SMTP_PASSWORD
            )

            server.send_message(message)

        return {
            "message": "Email sent successfully"
        }

    except Exception as exc:
        print(f"Email sending failed: {exc}")

        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to send email. Please try again later."
        )
