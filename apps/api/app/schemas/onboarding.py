from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, Field, HttpUrl


class TopicSource(BaseModel):
    kind: Literal["topic"]
    topic: Annotated[str, Field(min_length=2, max_length=500)]


class NotesSource(BaseModel):
    kind: Literal["notes"]
    text: Annotated[str, Field(min_length=20, max_length=50_000)]


class DocumentSource(BaseModel):
    kind: Literal["document"]
    document_id: str


class VideoSource(BaseModel):
    kind: Literal["video"]
    video_url: HttpUrl


OnboardingSource = Annotated[
    TopicSource | NotesSource | DocumentSource | VideoSource,
    Field(discriminator="kind"),
]


class LearningPreferences(BaseModel):
    styles: list[Literal["analogies", "examples", "practice", "concise"]] = Field(min_length=1, max_length=4)
    difficulty: int = Field(default=3, ge=1, le=5)


class CreateOnboardingSessionRequest(BaseModel):
    display_name: Annotated[str, Field(min_length=1, max_length=80)]


class UpdateOnboardingSourceRequest(BaseModel):
    source: OnboardingSource


class UpdateOnboardingPreferencesRequest(BaseModel):
    preferences: LearningPreferences


class RoadmapGenerationResponse(BaseModel):
    id: str
    status: Literal["queued"]
    roadmap_id: str
    created_at: datetime


class OnboardingSessionResponse(BaseModel):
    id: str
    display_name: str
    source: OnboardingSource | None = None
    preferences: LearningPreferences | None = None
    status: Literal["draft", "ready", "generating"]
    created_at: datetime
    updated_at: datetime
