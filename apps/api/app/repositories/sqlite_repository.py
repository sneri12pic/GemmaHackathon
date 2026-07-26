import json
import sqlite3
from datetime import UTC, datetime
from pathlib import Path
from typing import Any
from uuid import uuid4


def _now() -> str:
    return datetime.now(UTC).isoformat()


class SQLiteRepository:
    """Small durable adapter; each operation owns a connection for thread safety."""

    def __init__(self, database_path: Path) -> None:
        self.database_path = database_path
        database_path.parent.mkdir(parents=True, exist_ok=True)
        self._initialize()

    def _connect(self) -> sqlite3.Connection:
        connection = sqlite3.connect(self.database_path, timeout=10)
        connection.row_factory = sqlite3.Row
        connection.execute("PRAGMA foreign_keys = ON")
        return connection

    def _initialize(self) -> None:
        with self._connect() as connection:
            connection.executescript(
                """
                CREATE TABLE IF NOT EXISTS documents (
                    id TEXT PRIMARY KEY, file_name TEXT NOT NULL, media_type TEXT NOT NULL,
                    byte_size INTEGER NOT NULL, storage_path TEXT NOT NULL,
                    ingestion_status TEXT NOT NULL, created_at TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS onboarding_sessions (
                    id TEXT PRIMARY KEY, display_name TEXT NOT NULL, source TEXT,
                    preferences TEXT, status TEXT NOT NULL, generation_id TEXT,
                    created_at TEXT NOT NULL, updated_at TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS roadmap_generations (
                    id TEXT PRIMARY KEY, session_id TEXT NOT NULL UNIQUE, status TEXT NOT NULL,
                    roadmap_id TEXT, error_code TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
                    FOREIGN KEY(session_id) REFERENCES onboarding_sessions(id)
                );
                CREATE TABLE IF NOT EXISTS roadmaps (
                    id TEXT PRIMARY KEY, payload TEXT NOT NULL, created_at TEXT NOT NULL
                );
                """
            )

    @staticmethod
    def _dict(row: sqlite3.Row | None) -> dict[str, Any] | None:
        if row is None:
            return None
        result = dict(row)
        for key in ("source", "preferences", "payload"):
            if key in result and result[key] is not None:
                result[key] = json.loads(result[key])
        return result

    def create_document(self, *, file_name: str, media_type: str, byte_size: int, storage_path: str) -> dict[str, Any]:
        document_id = str(uuid4())
        created_at = _now()
        with self._connect() as connection:
            connection.execute(
                "INSERT INTO documents VALUES (?, ?, ?, ?, ?, ?, ?)",
                (document_id, file_name, media_type, byte_size, storage_path, "ready", created_at),
            )
        return self.get_document(document_id)  # type: ignore[return-value]

    def get_document(self, document_id: str) -> dict[str, Any] | None:
        with self._connect() as connection:
            return self._dict(connection.execute("SELECT * FROM documents WHERE id = ?", (document_id,)).fetchone())

    def create_session(self, display_name: str) -> dict[str, Any]:
        session_id, now = str(uuid4()), _now()
        with self._connect() as connection:
            connection.execute(
                "INSERT INTO onboarding_sessions VALUES (?, ?, NULL, NULL, 'draft', NULL, ?, ?)",
                (session_id, display_name, now, now),
            )
        return self.get_session(session_id)  # type: ignore[return-value]

    def get_session(self, session_id: str) -> dict[str, Any] | None:
        with self._connect() as connection:
            return self._dict(
                connection.execute("SELECT * FROM onboarding_sessions WHERE id = ?", (session_id,)).fetchone()
            )

    def update_session(self, session_id: str, **fields: object) -> dict[str, Any] | None:
        allowed = {"source", "preferences", "status", "generation_id"}
        fields = {key: value for key, value in fields.items() if key in allowed}
        if not fields:
            return self.get_session(session_id)
        fields["updated_at"] = _now()
        values: list[object] = []
        assignments: list[str] = []
        for key, value in fields.items():
            assignments.append(f"{key} = ?")
            values.append(json.dumps(value) if key in {"source", "preferences"} and value is not None else value)
        values.append(session_id)
        with self._connect() as connection:
            cursor = connection.execute(f"UPDATE onboarding_sessions SET {', '.join(assignments)} WHERE id = ?", values)
            if cursor.rowcount == 0:
                return None
        return self.get_session(session_id)

    def create_generation(self, session_id: str) -> dict[str, Any]:
        existing = self.get_generation_for_session(session_id)
        if existing:
            return existing
        generation_id, now = str(uuid4()), _now()
        try:
            with self._connect() as connection:
                connection.execute(
                    "INSERT INTO roadmap_generations VALUES (?, ?, 'queued', NULL, NULL, ?, ?)",
                    (generation_id, session_id, now, now),
                )
        except sqlite3.IntegrityError:
            return self.get_generation_for_session(session_id)  # type: ignore[return-value]
        return self.get_generation(generation_id)  # type: ignore[return-value]

    def get_generation(self, generation_id: str) -> dict[str, Any] | None:
        with self._connect() as connection:
            return self._dict(
                connection.execute("SELECT * FROM roadmap_generations WHERE id = ?", (generation_id,)).fetchone()
            )

    def get_generation_for_session(self, session_id: str) -> dict[str, Any] | None:
        with self._connect() as connection:
            return self._dict(
                connection.execute("SELECT * FROM roadmap_generations WHERE session_id = ?", (session_id,)).fetchone()
            )

    def list_pending_generation_ids(self) -> list[str]:
        with self._connect() as connection:
            return [
                row["id"]
                for row in connection.execute(
                    "SELECT id FROM roadmap_generations WHERE status IN ('queued', 'processing')"
                ).fetchall()
            ]

    def update_generation(self, generation_id: str, **fields: object) -> dict[str, Any] | None:
        allowed = {"status", "roadmap_id", "error_code"}
        fields = {key: value for key, value in fields.items() if key in allowed}
        fields["updated_at"] = _now()
        assignments = ", ".join(f"{key} = ?" for key in fields)
        with self._connect() as connection:
            cursor = connection.execute(
                f"UPDATE roadmap_generations SET {assignments} WHERE id = ?", [*fields.values(), generation_id]
            )
            if cursor.rowcount == 0:
                return None
        return self.get_generation(generation_id)

    def save_roadmap(self, roadmap_id: str, payload: dict[str, Any]) -> None:
        with self._connect() as connection:
            connection.execute(
                "INSERT OR REPLACE INTO roadmaps VALUES (?, ?, ?)",
                (roadmap_id, json.dumps(payload), _now()),
            )

    def get_roadmap(self, roadmap_id: str) -> dict[str, Any] | None:
        with self._connect() as connection:
            row = connection.execute("SELECT payload FROM roadmaps WHERE id = ?", (roadmap_id,)).fetchone()
        return json.loads(row["payload"]) if row else None
