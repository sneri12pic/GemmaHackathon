from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_onboarding_can_queue_a_tree_roadmap() -> None:
    session = client.post("/api/v1/onboarding-sessions", json={"display_name": "Ari"})
    assert session.status_code == 201
    session_id = session.json()["id"]

    source = client.put(
        f"/api/v1/onboarding-sessions/{session_id}/source",
        json={"source": {"kind": "topic", "topic": "Graph theory"}},
    )
    assert source.status_code == 200

    preferences = client.put(
        f"/api/v1/onboarding-sessions/{session_id}/preferences",
        json={"preferences": {"styles": ["analogies", "practice"], "difficulty": 3}},
    )
    assert preferences.status_code == 200
    assert preferences.json()["status"] == "ready"

    generation = client.post(f"/api/v1/onboarding-sessions/{session_id}/roadmap-generations")
    assert generation.status_code == 202
    assert generation.json()["status"] == "queued"


def test_onboarding_rejects_generation_before_preferences() -> None:
    session_id = client.post("/api/v1/onboarding-sessions", json={"display_name": "Ari"}).json()["id"]
    generation = client.post(f"/api/v1/onboarding-sessions/{session_id}/roadmap-generations")
    assert generation.status_code == 409
