from datetime import datetime
from typing import Literal

from pydantic import BaseModel


class DocumentResponse(BaseModel):
    id: str
    file_name: str
    media_type: str
    byte_size: int
    ingestion_status: Literal["ready", "failed"]
    created_at: datetime
