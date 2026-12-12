import logging
import os
import re
import uuid
from dataclasses import dataclass
from pathlib import Path


logger = logging.getLogger(__name__)

MAX_LOGO_SIZE = 2 * 1024 * 1024
MAX_VERIFICATION_DOCUMENT_SIZE = 10 * 1024 * 1024
MAX_RESUME_SIZE = 5 * 1024 * 1024


@dataclass(frozen=True)
class StoredPrivateFile:
    storage_key: str
    file_name: str
    content_type: str
    size_bytes: int


def _storage_root() -> Path:
    configured = os.getenv("TPP_PRIVATE_STORAGE_DIR")
    root = Path(configured) if configured else Path(__file__).with_name("private_uploads")
    root.mkdir(parents=True, exist_ok=True)
    return root.resolve()


def _safe_file_name(file_name: str | None) -> str:
    candidate = (file_name or "upload").replace("\\", "/").split("/")[-1]
    safe = re.sub(r"[^A-Za-z0-9._ -]", "_", candidate).strip(" .")
    return safe[:255] or "upload"


def store_private_upload(
    *,
    content: bytes,
    file_name: str | None,
    content_type: str | None,
    kind: str,
) -> StoredPrivateFile:
    if kind == "logo":
        limits = {
            "image/png": (".png", lambda data: data.startswith(b"\x89PNG\r\n\x1a\n")),
            "image/jpeg": (".jpg", lambda data: data.startswith(b"\xff\xd8\xff")),
            "image/webp": (
                ".webp",
                lambda data: data.startswith(b"RIFF") and data[8:12] == b"WEBP",
            ),
        }
        max_size = MAX_LOGO_SIZE
    elif kind in {"verification", "company_verification"}:
        limits = {
            "application/pdf": (".pdf", lambda data: data.startswith(b"%PDF-")),
        }
        max_size = MAX_VERIFICATION_DOCUMENT_SIZE
    elif kind == "resume":
        limits = {
            "application/pdf": (".pdf", lambda data: data.startswith(b"%PDF-")),
        }
        max_size = MAX_RESUME_SIZE
    else:
        raise ValueError("Unsupported private upload category.")

    if not content:
        raise ValueError("The uploaded file is empty.")
    if len(content) > max_size:
        raise ValueError(f"The uploaded file exceeds the {max_size // (1024 * 1024)} MB limit.")
    selected = limits.get(content_type or "")
    if selected is None or not selected[1](content):
        raise ValueError("The file type is not allowed or its contents are invalid.")

    extension = selected[0]
    storage_key = f"{uuid.uuid4().hex}{extension}"
    destination = _storage_root() / storage_key
    try:
        with destination.open("xb") as stored:
            stored.write(content)
    except OSError:
        logger.exception("Could not store a private college upload")
        raise

    return StoredPrivateFile(
        storage_key=storage_key,
        file_name=_safe_file_name(file_name),
        content_type=content_type or "",
        size_bytes=len(content),
    )


def private_file_path(storage_key: str) -> Path:
    if not re.fullmatch(r"[a-f0-9]{32}\.(?:png|jpg|webp|pdf)", storage_key):
        raise ValueError("Invalid private storage key.")
    root = _storage_root()
    path = (root / storage_key).resolve()
    if path.parent != root:
        raise ValueError("Invalid private storage location.")
    return path


def delete_private_file(storage_key: str | None) -> None:
    if not storage_key:
        return
    path = private_file_path(storage_key)
    try:
        if path.exists():
            path.unlink()
    except OSError:
        logger.exception("Could not remove a replaced private college upload")
