from datetime import UTC, datetime
from uuid import uuid4

from app.repositories.onboarding_repository import OnboardingRepository


class InMemoryOnboardingRepository(OnboardingRepository):
    """MVP repository boundary; replace with a SQLAlchemy/PostgreSQL implementation."""

    def __init__(self) -> None:
        self._sessions: dict[str, dict[str, object]] = {}

    def create(self, display_name: str) -> dict[str, object]:
        now = datetime.now(UTC)
        session = {
            "id": str(uuid4()), "display_name": display_name, "source": None,
            "preferences": None, "status": "draft", "created_at": now, "updated_at": now,
        }
        self._sessions[str(session["id"])] = session
        return session.copy()

    def get(self, session_id: str) -> dict[str, object] | None:
        session = self._sessions.get(session_id)
        return session.copy() if session else None

    def update(self, session_id: str, **fields: object) -> dict[str, object] | None:
        session = self._sessions.get(session_id)
        if not session:
            return None
        session.update(fields)
        session["updated_at"] = datetime.now(UTC)
        return session.copy()
