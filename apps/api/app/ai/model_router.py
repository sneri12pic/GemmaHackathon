from app.ai.providers import DeterministicRoadmapProvider, HostedGemmaProvider, RoadmapProvider
from app.core.config import Settings


def build_roadmap_provider(settings: Settings) -> RoadmapProvider:
    if settings.generation_mode == "local":
        return DeterministicRoadmapProvider()
    if settings.gemini_api_key:
        return HostedGemmaProvider(settings.gemini_api_key, settings.gemma_model)
    return DeterministicRoadmapProvider()
