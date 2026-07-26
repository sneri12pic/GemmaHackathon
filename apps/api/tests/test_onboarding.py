from conftest import ready_session
from fastapi.testclient import TestClient

from app.ai.providers import RoadmapProvider


class RaisingProvider(RoadmapProvider):
    def generate(self, session: dict):
        raise RuntimeError("provider unavailable")


def test_onboarding_generates_and_retrieves_canonical_roadmap(client: TestClient) -> None:
    session_id = ready_session(client)
    generation = client.post(f"/api/v1/onboarding-sessions/{session_id}/roadmap-generations")

    assert generation.status_code == 202
    assert generation.headers["location"].endswith(generation.json()["id"])
    generation_id = generation.json()["id"]
    status_response = client.get(f"/api/v1/roadmap-generations/{generation_id}")
    assert status_response.json()["status"] == "completed"

    roadmap_id = status_response.json()["roadmap_id"]
    roadmap = client.get(f"/api/v1/roadmaps/{roadmap_id}")
    assert roadmap.status_code == 200
    assert roadmap.json()["creationMode"] == "generated"
    assert roadmap.json()["schemaVersion"] == 1
    assert roadmap.json()["nodes"][0]["estimatedMinutes"] == 25
    assert roadmap.json()["edges"][0]["sourceNodeId"] == "foundation"


def test_generation_is_idempotent(client: TestClient) -> None:
    session_id = ready_session(client)
    first = client.post(f"/api/v1/onboarding-sessions/{session_id}/roadmap-generations")
    second = client.post(f"/api/v1/onboarding-sessions/{session_id}/roadmap-generations")
    assert second.status_code == 202
    assert first.json()["id"] == second.json()["id"]
    assert first.json()["roadmap_id"] is None
    assert second.json()["status"] == "completed"


def test_onboarding_resume_and_validation_errors(client: TestClient) -> None:
    created = client.post("/api/v1/onboarding-sessions", json={"display_name": "  Ari  "})
    assert created.status_code == 201
    assert created.headers["location"].endswith(created.json()["id"])
    resumed = client.get(created.headers["location"])
    assert resumed.json()["display_name"] == "Ari"

    incomplete = client.post(f"{created.headers['location']}/roadmap-generations")
    assert incomplete.status_code == 409
    assert incomplete.json()["error"]["code"] == "ONBOARDING_INCOMPLETE"

    duplicate_style = client.put(
        f"{created.headers['location']}/preferences",
        json={"preferences": {"styles": ["concise", "concise"], "difficulty": 3}},
    )
    assert duplicate_style.status_code == 422
    assert duplicate_style.json()["error"]["code"] == "VALIDATION_ERROR"


def test_missing_resources_have_stable_codes(client: TestClient) -> None:
    assert client.get("/api/v1/onboarding-sessions/missing").json()["error"]["code"] == "ONBOARDING_SESSION_NOT_FOUND"
    assert client.get("/api/v1/roadmap-generations/missing").json()["error"]["code"] == "GENERATION_NOT_FOUND"
    assert client.get("/api/v1/roadmaps/missing").json()["error"]["code"] == "ROADMAP_NOT_FOUND"


def test_video_requires_exactly_one_source(client: TestClient) -> None:
    session_id = client.post("/api/v1/onboarding-sessions", json={"display_name": "Ari"}).json()["id"]
    both = client.put(
        f"/api/v1/onboarding-sessions/{session_id}/source",
        json={"source": {"kind": "video", "document_id": "x", "video_url": "https://example.com/video"}},
    )
    neither = client.put(
        f"/api/v1/onboarding-sessions/{session_id}/source",
        json={"source": {"kind": "video"}},
    )
    assert both.status_code == 422
    assert neither.status_code == 422


def test_provider_failure_has_pollable_failed_state(client: TestClient) -> None:
    session_id = ready_session(client)
    client.app.state.onboarding_service.provider = RaisingProvider()
    generation = client.post(f"/api/v1/onboarding-sessions/{session_id}/roadmap-generations")
    polled = client.get(generation.headers["location"])
    assert polled.json()["status"] == "failed"
    assert polled.json()["error_code"] == "GENERATION_FAILED"

    retry = client.post(f"/api/v1/onboarding-sessions/{session_id}/roadmap-generations")
    assert retry.json()["id"] == generation.json()["id"]
