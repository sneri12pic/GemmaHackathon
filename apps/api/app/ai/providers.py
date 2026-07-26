import json
from abc import ABC, abstractmethod
from typing import Any
from urllib import request
from uuid import uuid4

from app.schemas.roadmap import Roadmap


class RoadmapProvider(ABC):
    @abstractmethod
    def generate(self, session: dict[str, Any]) -> Roadmap: ...


class DeterministicRoadmapProvider(RoadmapProvider):
    """Offline provider that exercises the full production contract without a key."""

    def generate(self, session: dict[str, Any]) -> Roadmap:
        source = session["source"]
        preferences = session["preferences"]
        if source["kind"] == "topic":
            subject = source["topic"].strip()
        elif source["kind"] == "notes":
            subject = " ".join(source["text"].split()[:8]).strip(".,") or "Your notes"
        elif source["kind"] == "video":
            subject = "Video study plan"
        else:
            subject = "Document study plan"
        document_id = source.get("document_id")
        references = [{"documentId": document_id}] if document_id else None
        difficulty = preferences["difficulty"]
        roadmap_id = str(uuid4())
        nodes = [
            {
                "id": "foundation",
                "title": f"{subject}: Foundations",
                "description": "Build the vocabulary and mental model needed for later topics.",
                "type": "root",
                "status": "available",
                "difficulty": max(1, difficulty - 1),
                "estimatedMinutes": 25,
                "learningObjectives": ["Explain the core ideas in your own words"],
                "sourceReferences": references,
            },
            {
                "id": "core-concepts",
                "title": "Core concepts",
                "description": "Connect the central ideas using examples and recall.",
                "type": "topic",
                "status": "locked",
                "difficulty": difficulty,
                "estimatedMinutes": 35,
                "learningObjectives": ["Apply the key concepts to a worked example"],
                "sourceReferences": references,
            },
            {
                "id": "practice",
                "title": "Guided practice",
                "description": "Check understanding and repair weak spots.",
                "type": "milestone",
                "status": "locked",
                "difficulty": min(5, difficulty + 1),
                "estimatedMinutes": 30,
                "learningObjectives": ["Complete a mixed practice set"],
                "sourceReferences": references,
            },
        ]
        return Roadmap.model_validate(
            {
                "id": roadmap_id,
                "userId": session["id"],
                "documentId": document_id,
                "title": f"{subject} roadmap",
                "description": f"A prerequisite-aware plan for {session['display_name']}.",
                "creationMode": "generated",
                "schemaVersion": 1,
                "nodes": nodes,
                "edges": [
                    {
                        "id": "foundation-to-core",
                        "sourceNodeId": "foundation",
                        "targetNodeId": "core-concepts",
                        "relationship": "prerequisite",
                    },
                    {
                        "id": "core-to-practice",
                        "sourceNodeId": "core-concepts",
                        "targetNodeId": "practice",
                        "relationship": "prerequisite",
                    },
                ],
            }
        )


class HostedGemmaProvider(RoadmapProvider):
    def __init__(self, api_key: str, model: str) -> None:
        self.api_key = api_key
        self.model = model

    def generate(self, session: dict[str, Any]) -> Roadmap:
        prompt = (
            "Return only JSON matching this roadmap shape: id,userId,documentId,title,description,"
            "creationMode='generated',schemaVersion,nodes,edges. Build a small prerequisite DAG. "
            f"Onboarding session: {json.dumps(session, default=str)}"
        )
        body = json.dumps(
            {
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {"temperature": 0.1, "responseMimeType": "application/json"},
            }
        ).encode()
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent?key={self.api_key}"
        api_request = request.Request(url, data=body, headers={"Content-Type": "application/json"}, method="POST")
        with request.urlopen(api_request, timeout=45) as response:  # noqa: S310 - fixed Google API host
            result = json.loads(response.read())
        payload = json.loads(result["candidates"][0]["content"]["parts"][0]["text"])
        payload.setdefault("id", str(uuid4()))
        payload.setdefault("userId", session["id"])
        payload.setdefault("creationMode", "generated")
        payload.setdefault("schemaVersion", 1)
        return Roadmap.model_validate(payload)
