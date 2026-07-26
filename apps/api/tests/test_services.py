from pathlib import Path

from app.ai.model_router import build_roadmap_provider
from app.ai.providers import DeterministicRoadmapProvider, HostedGemmaProvider, RoadmapProvider
from app.core.config import Settings
from app.repositories.sqlite_repository import SQLiteRepository
from app.schemas.roadmap import Roadmap
from app.services.onboarding_service import OnboardingService


def test_model_router_uses_local_without_key(tmp_path: Path) -> None:
    provider = build_roadmap_provider(Settings(database_path=tmp_path / "db", upload_directory=tmp_path / "u"))
    assert isinstance(provider, DeterministicRoadmapProvider)


def test_model_router_uses_hosted_with_key(tmp_path: Path) -> None:
    settings = Settings(database_path=tmp_path / "db", upload_directory=tmp_path / "u", gemini_api_key="secret")
    assert isinstance(build_roadmap_provider(settings), HostedGemmaProvider)


class InvalidProvider(RoadmapProvider):
    def generate(self, session: dict) -> Roadmap:
        return Roadmap.model_validate(
            {
                "id": "bad",
                "userId": session["id"],
                "title": "Bad",
                "creationMode": "generated",
                "schemaVersion": 1,
                "nodes": [
                    {"id": "a", "title": "A", "type": "root", "status": "available"},
                    {"id": "b", "title": "B", "type": "topic", "status": "locked"},
                ],
                "edges": [
                    {"id": "ab", "sourceNodeId": "a", "targetNodeId": "b", "relationship": "prerequisite"},
                    {"id": "ba", "sourceNodeId": "b", "targetNodeId": "a", "relationship": "prerequisite"},
                ],
            }
        )


def test_invalid_provider_output_is_never_persisted(tmp_path: Path) -> None:
    repository = SQLiteRepository(tmp_path / "db.sqlite")
    service = OnboardingService(repository, InvalidProvider())
    session = service.create("Ari")
    repository.update_session(
        session["id"], source={"kind": "topic", "topic": "Graphs"}, preferences={"styles": ["concise"], "difficulty": 3}
    )
    generation, _ = service.queue_roadmap_generation(session["id"])
    service.run_generation(generation["id"])
    assert service.get_generation(generation["id"])["status"] == "failed"
    assert service.get_generation(generation["id"])["error_code"] == "INVALID_ROADMAP"
    assert repository.get_roadmap("bad") is None
    retried, should_run = service.queue_roadmap_generation(session["id"])
    assert should_run is True
    assert retried["id"] == generation["id"]
    assert retried["status"] == "queued"
    assert retried["error_code"] is None


def test_sqlite_sessions_survive_repository_restart(tmp_path: Path) -> None:
    path = tmp_path / "db.sqlite"
    first = SQLiteRepository(path)
    session = first.create_session("Ari")
    second = SQLiteRepository(path)
    assert second.get_session(session["id"])["display_name"] == "Ari"
