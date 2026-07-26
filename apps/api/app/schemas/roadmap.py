from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class SourceReference(BaseModel):
    model_config = ConfigDict(populate_by_name=True, serialize_by_alias=True)
    document_id: str = Field(alias="documentId", min_length=1)
    chunk_id: str | None = Field(default=None, alias="chunkId")
    page_number: int | None = Field(default=None, alias="pageNumber", ge=1)
    section_title: str | None = Field(default=None, alias="sectionTitle")


class RoadmapNode(BaseModel):
    model_config = ConfigDict(populate_by_name=True, serialize_by_alias=True)
    id: str = Field(min_length=1)
    title: str = Field(min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    type: Literal["root", "topic", "task", "milestone"]
    status: Literal["locked", "available", "active", "completed"]
    difficulty: int | None = Field(default=None, ge=1, le=5)
    estimated_minutes: int | None = Field(default=None, alias="estimatedMinutes", ge=0)
    learning_objectives: list[Annotated[str, Field(min_length=1)]] | None = Field(
        default=None, alias="learningObjectives"
    )
    source_references: list[SourceReference] | None = Field(default=None, alias="sourceReferences")

    @field_validator("title")
    @classmethod
    def title_is_not_blank(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Node title cannot be blank.")
        return value


class RoadmapEdge(BaseModel):
    model_config = ConfigDict(populate_by_name=True, serialize_by_alias=True)
    id: str = Field(min_length=1)
    source_node_id: str = Field(alias="sourceNodeId", min_length=1)
    target_node_id: str = Field(alias="targetNodeId", min_length=1)
    relationship: Literal["prerequisite"] = "prerequisite"


class Roadmap(BaseModel):
    model_config = ConfigDict(populate_by_name=True, serialize_by_alias=True)
    id: str = Field(min_length=1)
    user_id: str = Field(alias="userId", min_length=1)
    document_id: str | None = Field(default=None, alias="documentId")
    title: str = Field(min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    creation_mode: Literal["manual", "generated"] = Field(alias="creationMode")
    schema_version: int = Field(alias="schemaVersion", ge=1)
    nodes: list[RoadmapNode] = Field(min_length=1, max_length=100)
    edges: list[RoadmapEdge] = Field(max_length=300)

    @field_validator("title")
    @classmethod
    def title_is_not_blank(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Roadmap title cannot be blank.")
        return value
