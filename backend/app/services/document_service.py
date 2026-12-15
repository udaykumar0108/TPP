
import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile


BASE_DIR = Path(__file__).resolve().parents[2]
UPLOAD_BASE_DIR = BASE_DIR / "uploads" / "verification"

MAX_FILE_SIZE = 5 * 1024 * 1024

FILE_SIGNATURES = {
    "pdf": (b"%PDF-", "application/pdf"),
    "jpg": (b"\xff\xd8\xff", "image/jpeg"),
    "png": (b"\x89PNG\r\n\x1a\n", "image/png"),
}


def save_verification_document(
    upload_file: UploadFile,
    category: str
) -> str:

    if category not in {"colleges", "companies"}:
        raise HTTPException(
            status_code=400,
            detail="Invalid document category"
        )

    category_dir = UPLOAD_BASE_DIR / category
    category_dir.mkdir(parents=True, exist_ok=True)

    saved_path = None

    try:
        first_chunk = upload_file.file.read(65536)

        if not first_chunk:
            raise HTTPException(
                status_code=400,
                detail="Uploaded document is empty"
            )

        detected_extension = None
        detected_content_type = None

        for extension, (signature, content_type) in FILE_SIGNATURES.items():
            if first_chunk.startswith(signature):
                detected_extension = extension
                detected_content_type = content_type
                break

        if detected_extension is None:
            raise HTTPException(
                status_code=400,
                detail="Invalid document file format"
            )

        if upload_file.content_type != detected_content_type:
            raise HTTPException(
                status_code=400,
                detail="File content does not match its declared type"
            )

        filename = f"{uuid.uuid4().hex}.{detected_extension}"
        saved_path = category_dir / filename

        total_size = 0

        with saved_path.open("wb") as destination:
            chunk = first_chunk

            while chunk:
                total_size += len(chunk)

                if total_size > MAX_FILE_SIZE:
                    raise HTTPException(
                        status_code=413,
                        detail="Document size must not exceed 5 MB"
                    )

                destination.write(chunk)
                chunk = upload_file.file.read(65536)

        return str(
            saved_path.relative_to(BASE_DIR)
        ).replace("\\", "/")

    except HTTPException:
        if saved_path and saved_path.exists():
            saved_path.unlink()
        raise

    except OSError:
        if saved_path and saved_path.exists():
            saved_path.unlink()

        raise HTTPException(
            status_code=500,
            detail="Unable to save verification document"
        )


def delete_verification_document(relative_path: str) -> None:

    if not relative_path:
        return

    try:
        target_path = (BASE_DIR / relative_path).resolve()
        allowed_base = UPLOAD_BASE_DIR.resolve()

        if not target_path.is_relative_to(allowed_base):
            return

        if target_path.is_file():
            target_path.unlink()

    except OSError:
        pass
