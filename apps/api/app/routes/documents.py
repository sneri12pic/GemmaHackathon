from datetime import UTC, datetime
from uuid import uuid4

from fastapi import APIRouter, File, HTTPException, UploadFile, status
from pydantic import BaseModel

router = APIRouter(prefix="/documents", tags=["documents"])

SUPPORTED_MEDIA_TYPES = {
    "application/pdf", "text/plain", "text/markdown",
    "video/mp4", "video/webm", "video/quicktime",
}


class DocumentUploadResponse(BaseModel):
    id: str
    file_name: str
    media_type: str
    ingestion_status: str
    created_at: datetime


@router.post("", response_model=DocumentUploadResponse, status_code=status.HTTP_201_CREATED)
async def upload_document(file: UploadFile = File(...)) -> DocumentUploadResponse:
    """Accept a source file and return its resource identifier for onboarding.

    Storage and extraction are intentionally delegated to the document service added
    in the next layer; the endpoint contract remains stable when that happens.
    """
    media_type = file.content_type or "application/octet-stream"
    if media_type not in SUPPORTED_MEDIA_TYPES:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Supported sources are PDF, plain text, Markdown, MP4, WebM, and MOV.",
        )
    if not file.filename:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="A filename is required.")
    return DocumentUploadResponse(
        id=str(uuid4()), file_name=file.filename, media_type=media_type,
        ingestion_status="queued", created_at=datetime.now(UTC),
    )
