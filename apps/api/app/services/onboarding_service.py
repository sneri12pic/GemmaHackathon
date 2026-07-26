from typing import Any

from app.ai.providers import RoadmapProvider
from app.core.errors import AppError
from app.domain.roadmap_graph_validator import RoadmapValidationError, validate_roadmap_graph
from app.repositories.onboarding_repository import OnboardingRepository
from app.schemas.onboarding import LearningPreferences, OnboardingSource


class OnboardingService:
    def __init__(self, repository: OnboardingRepository, provider: RoadmapProvider) -> None:
        self.repository = repository
        self.provider = provider

    def create(self, display_name: str) -> dict[str, Any]:
        return self.repository.create_session(display_name)

    def get(self, session_id: str) -> dict[str, Any]:
        session = self.repository.get_session(session_id)
        if not session:
            raise AppError(404, "ONBOARDING_SESSION_NOT_FOUND", "Onboarding session not found.")
        return session

    def set_source(self, session_id: str, source: OnboardingSource) -> dict[str, Any]:
        session = self.get(session_id)
        if session.get("generation_id"):
            raise AppError(409, "SESSION_ALREADY_SUBMITTED", "A submitted onboarding session cannot be changed.")
        source_data = source.model_dump(mode="json", exclude_none=True)
        document_id = source_data.get("document_id")
        if document_id:
            document = self.repository.get_document(document_id)
            if not document:
                raise AppError(404, "DOCUMENT_NOT_FOUND", "The selected uploaded resource was not found.")
            is_video = document["media_type"].startswith("video/")
            if source_data["kind"] == "video" and not is_video:
                raise AppError(422, "SOURCE_TYPE_MISMATCH", "The selected resource is not a supported video.")
            if source_data["kind"] == "document" and is_video:
                raise AppError(422, "SOURCE_TYPE_MISMATCH", "Use the video source type for uploaded videos.")
        return self._save(session_id, source=source_data)

    def set_preferences(self, session_id: str, preferences: LearningPreferences) -> dict[str, Any]:
        session = self.get(session_id)
        if session.get("generation_id"):
            raise AppError(409, "SESSION_ALREADY_SUBMITTED", "A submitted onboarding session cannot be changed.")
        return self._save(session_id, preferences=preferences.model_dump())

    def queue_roadmap_generation(self, session_id: str) -> tuple[dict[str, Any], bool]:
        session = self.get(session_id)
        existing = self.repository.get_generation_for_session(session_id)
        if existing:
            if existing["status"] == "failed":
                existing = self.repository.update_generation(
                    existing["id"], status="queued", roadmap_id=None, error_code=None
                )
                self.repository.update_session(session_id, status="generating")
                return existing, True  # type: ignore[return-value]
            return existing, False
        if not session["source"] or not session["preferences"]:
            raise AppError(
                409,
                "ONBOARDING_INCOMPLETE",
                "A source and at least one learning preference are required before generating a roadmap.",
            )
        generation = self.repository.create_generation(session_id)
        self.repository.update_session(session_id, status="generating", generation_id=generation["id"])
        return generation, True

    def get_generation(self, generation_id: str) -> dict[str, Any]:
        generation = self.repository.get_generation(generation_id)
        if not generation:
            raise AppError(404, "GENERATION_NOT_FOUND", "Roadmap generation not found.")
        return generation

    def run_generation(self, generation_id: str) -> None:
        generation = self.get_generation(generation_id)
        if generation["status"] not in {"queued", "processing"}:
            return
        self.repository.update_generation(generation_id, status="processing", error_code=None)
        session = self.get(generation["session_id"])
        try:
            roadmap = self.provider.generate(session)
            document_ids = set()
            document_id = session["source"].get("document_id")
            if document_id:
                document_ids.add(document_id)
            validate_roadmap_graph(roadmap, known_document_ids=document_ids)
            payload = roadmap.model_dump(mode="json", by_alias=True, exclude_none=True)
            self.repository.save_roadmap(roadmap.id, payload)
            self.repository.update_generation(generation_id, status="completed", roadmap_id=roadmap.id)
            self.repository.update_session(session["id"], status="completed")
        except (RoadmapValidationError, ValueError):
            self.repository.update_generation(generation_id, status="failed", error_code="INVALID_ROADMAP")
            self.repository.update_session(session["id"], status="failed")
        except Exception:
            self.repository.update_generation(generation_id, status="failed", error_code="GENERATION_FAILED")
            self.repository.update_session(session["id"], status="failed")

    def get_roadmap(self, roadmap_id: str) -> dict[str, Any]:
        roadmap = self.repository.get_roadmap(roadmap_id)
        if not roadmap:
            raise AppError(404, "ROADMAP_NOT_FOUND", "Roadmap not found.")
        return roadmap

    def _save(self, session_id: str, **fields: object) -> dict[str, Any]:
        session = self.repository.update_session(session_id, **fields)
        if not session:
            raise AppError(404, "ONBOARDING_SESSION_NOT_FOUND", "Onboarding session not found.")
        target_status = "ready" if session.get("source") and session.get("preferences") else "draft"
        if session["status"] != target_status:
            session = self.repository.update_session(session_id, status=target_status)
        return session  # type: ignore[return-value]
