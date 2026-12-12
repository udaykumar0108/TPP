import hashlib
import hmac
import os
import secrets
from datetime import datetime, timedelta, timezone

import jwt

JWT_ALGORITHM = "HS256"
JWT_ISSUER = "tpp-api"


def jwt_secret_key() -> str:
    secret = os.getenv("JWT_SECRET_KEY", "")
    if len(secret.encode("utf-8")) < 32:
        raise RuntimeError(
            "JWT_SECRET_KEY must be configured with at least 32 bytes of entropy."
        )
    return secret


def access_token_expiry_minutes() -> int:
    try:
        minutes = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))
    except ValueError as exc:
        raise RuntimeError("ACCESS_TOKEN_EXPIRE_MINUTES must be an integer.") from exc
    if not 1 <= minutes <= 1440:
        raise RuntimeError("ACCESS_TOKEN_EXPIRE_MINUTES must be between 1 and 1440.")
    return minutes


def create_access_token(
    user_id: int,
    expires_minutes: int | None = None,
    *,
    role: str | None = None,
    token_version: int = 0,
) -> str:
    lifetime = (
        expires_minutes if expires_minutes is not None else access_token_expiry_minutes()
    )
    if not 1 <= lifetime <= 1440:
        raise ValueError("Access-token lifetime must be between 1 and 1440 minutes.")
    now = datetime.now(timezone.utc)
    payload: dict[str, int | str | datetime] = {
        "sub": str(user_id),
        "iss": JWT_ISSUER,
        "iat": now,
        "exp": now + timedelta(minutes=lifetime),
        "token_version": token_version,
    }
    if role is not None:
        payload["role"] = role
    return jwt.encode(
        payload,
        jwt_secret_key(),
        algorithm=JWT_ALGORITHM,
    )


def decode_access_token_claims(token: str) -> dict[str, object]:
    payload = jwt.decode(
        token,
        jwt_secret_key(),
        algorithms=[JWT_ALGORITHM],
        issuer=JWT_ISSUER,
        options={"require": ["exp", "iat", "iss", "sub"]},
    )
    subject = payload.get("sub")
    if not isinstance(subject, str) or not subject.isdecimal():
        raise jwt.InvalidTokenError("Invalid token subject")
    version = payload.get("token_version", 0)
    if not isinstance(version, int) or version < 0:
        raise jwt.InvalidTokenError("Invalid token version")
    return payload


def decode_access_token(token: str) -> int:
    payload = decode_access_token_claims(token)
    return int(str(payload["sub"]))


def hash_password(password: str) -> str:
    """Store a salted scrypt digest instead of the submitted password."""
    salt = secrets.token_bytes(16)
    password_hash = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt,
        n=2**14,
        r=8,
        p=1,
        dklen=64,
    )
    return f"scrypt${salt.hex()}${password_hash.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Check a submitted password without a direct, timing-sensitive string compare."""
    try:
        algorithm, salt_hex, expected_hash = stored_hash.split("$", maxsplit=2)
        if algorithm != "scrypt":
            return False
        salt = bytes.fromhex(salt_hex)
        expected = bytes.fromhex(expected_hash)
    except ValueError:
        return False

    actual = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt,
        n=2**14,
        r=8,
        p=1,
        dklen=len(expected),
    )
    return hmac.compare_digest(actual, expected)
