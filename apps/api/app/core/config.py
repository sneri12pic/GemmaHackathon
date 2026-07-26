import os
from dataclasses import dataclass, field
from pathlib import Path


def _cors_origins() -> list[str]:
    value = os.getenv("CORS_ORIGINS", "http://localhost:8081,http://localhost:19006,http://127.0.0.1:8081")
    return [origin.strip() for origin in value.split(",") if origin.strip()]


@dataclass(slots=True)
class Settings:
    database_path: Path = field(default_factory=lambda: Path(os.getenv("DATABASE_PATH", "data/gemma.db")))
    upload_directory: Path = field(default_factory=lambda: Path(os.getenv("UPLOAD_DIRECTORY", "data/uploads")))
    max_upload_bytes: int = field(default_factory=lambda: int(os.getenv("MAX_UPLOAD_BYTES", str(50 * 1024 * 1024))))
    cors_origins: list[str] = field(default_factory=_cors_origins)
    gemini_api_key: str | None = field(default_factory=lambda: os.getenv("GEMINI_API_KEY"))
    gemma_model: str = field(
        default_factory=lambda: os.getenv("GEMMA_MODEL", os.getenv("MODEL_DEFAULT", "gemma-4-26b-a4b-it"))
    )
    generation_mode: str = field(default_factory=lambda: os.getenv("GENERATION_MODE", "auto"))


def get_settings() -> Settings:
    return Settings()
