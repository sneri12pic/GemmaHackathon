from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, Field, HttpUrl, field_validator, model_validator


class TopicSource(BaseModel):
    kind: Literal["topic"]
    topic: Annotated[str, Field(min_length=2, max_length=500)]


class NotesSource(BaseModel):
    kind: Literal["notes"]
    text: Annotated[str, Field(min_length=20, max_length=50_000)]


class DocumentSource(BaseModel):
    kind: Literal["document"]
    document_id: Annotated[str, Field(min_length=1, max_length=100)]


class VideoSource(BaseModel):
    kind: Literal["video"]
    document_id: Annotated[str, Field(min_length=1, max_length=100)] | None = None
    video_url: HttpUrl | None = None

    @model_validator(mode="after")
    def exactly_one_video_source(self) -> "VideoSource":
        if (self.document_id is None) == (self.video_url is None):
            raise ValueError("Provide exactly one of document_id or video_url.")
        return self


OnboardingSource = Annotated[
    TopicSource | NotesSource | DocumentSource | VideoSource,
    Field(discriminator="kind"),
]


class LearningPreferences(BaseModel):
    styles: list[Literal["analogies", "examples", "practice", "concise"]] = Field(min_length=1, max_length=4)
    difficulty: int = Field(default=3, ge=1, le=5)

    @field_validator("styles")
    @classmethod
    def styles_are_unique(cls, value: list[str]) -> list[str]:
        if len(value) != len(set(value)):
            raise ValueError("Learning styles must be unique.")
        return value


class CreateOnboardingSessionRequest(BaseModel):
    display_name: Annotated[str, Field(min_length=1, max_length=80)]

    @field_validator("display_name")
    @classmethod
    def name_is_not_blank(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Display name cannot be blank.")
        return value


class UpdateOnboardingSourceRequest(BaseModel):
    source: OnboardingSource


class UpdateOnboardingPreferencesRequest(BaseModel):
    preferences: LearningPreferences


class RoadmapGenerationResponse(BaseModel):
    id: str
    session_id: str
    status: Literal["queued", "processing", "completed", "failed"]
    roadmap_id: str | None = None
    error_code: str | None = None
    created_at: datetime
    updated_at: datetime


class OnboardingSessionResponse(BaseModel):
    id: str
    display_name: str
    source: OnboardingSource | None = None
    preferences: LearningPreferences | None = None
    status: Literal["draft", "ready", "generating", "completed", "failed"]
    generation_id: str | None = None
    created_at: datetime
    updated_at: datetime
