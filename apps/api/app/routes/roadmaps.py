from fastapi import APIRouter, Depends

from app.routes.onboarding import get_onboarding_service
from app.schemas.onboarding import RoadmapGenerationResponse
from app.schemas.roadmap import Roadmap
from app.services.onboarding_service import OnboardingService

router = APIRouter(tags=["roadmaps"])


@router.get("/roadmap-generations/{generation_id}", response_model=RoadmapGenerationResponse)
async def get_roadmap_generation(
    generation_id: str,
    service: OnboardingService = Depends(get_onboarding_service),
) -> dict[str, object]:
    return service.get_generation(generation_id)


@router.get("/roadmaps/{roadmap_id}", response_model=Roadmap)
async def get_roadmap(
    roadmap_id: str,
    service: OnboardingService = Depends(get_onboarding_service),
) -> dict[str, object]:
    return service.get_roadmap(roadmap_id)
