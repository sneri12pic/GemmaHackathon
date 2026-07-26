from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app


@pytest.fixture
def settings(tmp_path: Path) -> Settings:
    return Settings(
        database_path=tmp_path / "gemma-test.db",
        upload_directory=tmp_path / "uploads",
        max_upload_bytes=1024,
        cors_origins=["http://localhost:8081"],
        generation_mode="local",
    )


@pytest.fixture
def client(settings: Settings):
    with TestClient(create_app(settings)) as test_client:
        yield test_client


def ready_session(client: TestClient, source: dict | None = None) -> str:
    response = client.post("/api/v1/onboarding-sessions", json={"display_name": "Ari"})
    session_id = response.json()["id"]
    client.put(
        f"/api/v1/onboarding-sessions/{session_id}/source",
        json={"source": source or {"kind": "topic", "topic": "Graph theory"}},
    )
    client.put(
        f"/api/v1/onboarding-sessions/{session_id}/preferences",
        json={"preferences": {"styles": ["analogies", "practice"], "difficulty": 3}},
    )
    return session_id
