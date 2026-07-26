from io import BytesIO

from fastapi.testclient import TestClient


def test_upload_and_get_document(client: TestClient) -> None:
    response = client.post(
        "/api/v1/documents",
        files={"file": ("../lecture.md", BytesIO(b"# Graphs\nUseful notes"), "text/markdown")},
    )
    assert response.status_code == 201
    assert response.json()["file_name"] == "lecture.md"
    assert response.json()["byte_size"] == 21
    assert response.json()["ingestion_status"] == "ready"
    metadata = client.get(response.headers["location"])
    assert metadata.json() == response.json()
    assert "storage_path" not in metadata.json()


def test_upload_rejects_mismatched_and_oversized_files(client: TestClient) -> None:
    mismatch = client.post("/api/v1/documents", files={"file": ("notes.pdf", BytesIO(b"hello"), "text/plain")})
    assert mismatch.status_code == 415
    assert mismatch.json()["error"]["code"] == "UNSUPPORTED_FILE_TYPE"

    oversized = client.post("/api/v1/documents", files={"file": ("notes.txt", BytesIO(b"x" * 1025), "text/plain")})
    assert oversized.status_code == 413
    assert oversized.json()["error"]["code"] == "FILE_TOO_LARGE"


def test_document_and_video_source_type_must_match(client: TestClient) -> None:
    video = client.post(
        "/api/v1/documents", files={"file": ("lesson.mp4", BytesIO(b"not-real-video"), "video/mp4")}
    ).json()
    session_id = client.post("/api/v1/onboarding-sessions", json={"display_name": "Ari"}).json()["id"]
    mismatch = client.put(
        f"/api/v1/onboarding-sessions/{session_id}/source",
        json={"source": {"kind": "document", "document_id": video["id"]}},
    )
    assert mismatch.status_code == 422
    assert mismatch.json()["error"]["code"] == "SOURCE_TYPE_MISMATCH"
    accepted = client.put(
        f"/api/v1/onboarding-sessions/{session_id}/source",
        json={"source": {"kind": "video", "document_id": video["id"]}},
    )
    assert accepted.status_code == 200


def test_unknown_document(client: TestClient) -> None:
    response = client.get("/api/v1/documents/nope")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "DOCUMENT_NOT_FOUND"

    session_id = client.post("/api/v1/onboarding-sessions", json={"display_name": "Ari"}).json()["id"]
    selection = client.put(
        f"/api/v1/onboarding-sessions/{session_id}/source",
        json={"source": {"kind": "document", "document_id": "nope"}},
    )
    assert selection.status_code == 404
    assert selection.json()["error"]["code"] == "DOCUMENT_NOT_FOUND"
