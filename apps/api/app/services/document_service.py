from pathlib import Path
from uuid import uuid4

from fastapi import UploadFile

from app.core.errors import AppError
from app.repositories.onboarding_repository import OnboardingRepository

SUPPORTED_FILES: dict[str, set[str]] = {
    ".pdf": {"application/pdf"},
    ".txt": {"text/plain"},
    ".md": {"text/markdown", "text/plain"},
    ".mp4": {"video/mp4"},
    ".webm": {"video/webm"},
    ".mov": {"video/quicktime"},
}


class DocumentService:
    def __init__(self, repository: OnboardingRepository, upload_directory: Path, max_upload_bytes: int) -> None:
        self.repository = repository
        self.upload_directory = upload_directory
        self.max_upload_bytes = max_upload_bytes
        upload_directory.mkdir(parents=True, exist_ok=True)

    async def upload(self, file: UploadFile) -> dict[str, object]:
        if not file.filename:
            raise AppError(422, "FILE_NAME_REQUIRED", "A filename is required.")
        # Browsers may send a fake Windows path even when the server runs on Linux.
        display_name = Path(file.filename.replace("\\", "/")).name
        if (
            display_name in {"", ".", ".."}
            or len(display_name) > 255
            or any(ord(character) < 32 for character in display_name)
        ):
            raise AppError(422, "INVALID_FILE_NAME", "The filename is invalid.")
        extension = Path(display_name).suffix.lower()
        media_type = (file.content_type or "application/octet-stream").split(";", 1)[0].strip().lower()
        if extension not in SUPPORTED_FILES or media_type not in SUPPORTED_FILES[extension]:
            raise AppError(
                415,
                "UNSUPPORTED_FILE_TYPE",
                "Supported sources are PDF, plain text, Markdown, MP4, WebM, and MOV with matching content types.",
            )

        content = await file.read(self.max_upload_bytes + 1)
        await file.close()
        if not content:
            raise AppError(422, "EMPTY_FILE", "The uploaded file is empty.")
        if len(content) > self.max_upload_bytes:
            raise AppError(413, "FILE_TOO_LARGE", f"Files must be at most {self.max_upload_bytes} bytes.")

        storage_path = self.upload_directory / f"{uuid4().hex}{extension}"
        storage_path.write_bytes(content)
        try:
            return self.repository.create_document(
                file_name=display_name,
                media_type=media_type,
                byte_size=len(content),
                storage_path=str(storage_path.resolve()),
            )
        except Exception:
            storage_path.unlink(missing_ok=True)
            raise

    def get(self, document_id: str) -> dict[str, object]:
        document = self.repository.get_document(document_id)
        if not document:
            raise AppError(404, "DOCUMENT_NOT_FOUND", "Document not found.")
        return document
