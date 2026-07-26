from fastapi import APIRouter, Depends, File, Request, Response, UploadFile, status

from app.schemas.documents import DocumentResponse
from app.services.document_service import DocumentService

router = APIRouter(prefix="/documents", tags=["documents"])


def get_document_service(request: Request) -> DocumentService:
    return request.app.state.document_service


@router.post("", response_model=DocumentResponse, status_code=status.HTTP_201_CREATED)
async def upload_document(
    response: Response,
    file: UploadFile = File(...),
    service: DocumentService = Depends(get_document_service),
) -> dict[str, object]:
    document = await service.upload(file)
    response.headers["Location"] = f"/api/v1/documents/{document['id']}"
    return document


@router.get("/{document_id}", response_model=DocumentResponse)
async def get_document(
    document_id: str,
    service: DocumentService = Depends(get_document_service),
) -> dict[str, object]:
    return service.get(document_id)
