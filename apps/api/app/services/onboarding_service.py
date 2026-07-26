from datetime import UTC, datetime
from uuid import uuid4

from fastapi import HTTPException, status

from app.repositories.onboarding_repository import OnboardingRepository
from app.schemas.onboarding import LearningPreferences, OnboardingSource


class OnboardingService:
    def __init__(self, repository: OnboardingRepository) -> None:
        self._repository = repository

    def create(self, display_name: str) -> dict[str, object]:
        return dict(self._repository.create(display_name))

    def get(self, session_id: str) -> dict[str, object]:
        session = self._repository.get(session_id)
        if not session:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Onboarding session not found.")
        return dict(session)

    def set_source(self, session_id: str, source: OnboardingSource) -> dict[str, object]:
        self.get(session_id)
        return self._save(session_id, source=source.model_dump(mode="json"))

    def set_preferences(self, session_id: str, preferences: LearningPreferences) -> dict[str, object]:
        self.get(session_id)
        return self._save(session_id, preferences=preferences.model_dump())

    def queue_roadmap_generation(self, session_id: str) -> dict[str, object]:
        session = self.get(session_id)
        if not session["source"] or not session["preferences"]:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A source and at least one learning preference are required before generating a roadmap.",
            )
        self._save(session_id, status="generating")
        return {
            "id": str(uuid4()), "status": "queued", "roadmap_id": str(uuid4()), "created_at": datetime.now(UTC),
        }

    def _save(self, session_id: str, **fields: object) -> dict[str, object]:
        session = self._repository.update(session_id, **fields)
        if not session:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Onboarding session not found.")
        source = session.get("source")
        preferences = session.get("preferences")
        if source and preferences and session["status"] == "draft":
            session = self._repository.update(session_id, status="ready")
        return dict(session)
