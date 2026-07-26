from fastapi import APIRouter, Depends, Response, status

from app.repositories.in_memory_onboarding_repository import InMemoryOnboardingRepository
from app.schemas.onboarding import (
    CreateOnboardingSessionRequest, OnboardingSessionResponse, RoadmapGenerationResponse,
    UpdateOnboardingPreferencesRequest, UpdateOnboardingSourceRequest,
)
from app.services.onboarding_service import OnboardingService

router = APIRouter(prefix="/onboarding-sessions", tags=["onboarding"])
_service = OnboardingService(InMemoryOnboardingRepository())


def get_onboarding_service() -> OnboardingService:
    return _service


@router.post("", response_model=OnboardingSessionResponse, status_code=status.HTTP_201_CREATED)
async def create_session(
    payload: CreateOnboardingSessionRequest,
    response: Response,
    service: OnboardingService = Depends(get_onboarding_service),
) -> dict[str, object]:
    session = service.create(payload.display_name)
    response.headers["Location"] = f"/api/v1/onboarding-sessions/{session['id']}"
    return session


@router.get("/{session_id}", response_model=OnboardingSessionResponse)
async def get_session(session_id: str, service: OnboardingService = Depends(get_onboarding_service)) -> dict[str, object]:
    return service.get(session_id)


@router.put("/{session_id}/source", response_model=OnboardingSessionResponse)
async def update_source(
    session_id: str,
    payload: UpdateOnboardingSourceRequest,
    service: OnboardingService = Depends(get_onboarding_service),
) -> dict[str, object]:
    return service.set_source(session_id, payload.source)


@router.put("/{session_id}/preferences", response_model=OnboardingSessionResponse)
async def update_preferences(
    session_id: str,
    payload: UpdateOnboardingPreferencesRequest,
    service: OnboardingService = Depends(get_onboarding_service),
) -> dict[str, object]:
    return service.set_preferences(session_id, payload.preferences)


@router.post("/{session_id}/roadmap-generations", response_model=RoadmapGenerationResponse, status_code=status.HTTP_202_ACCEPTED)
async def create_roadmap_generation(
    session_id: str, service: OnboardingService = Depends(get_onboarding_service)
) -> dict[str, object]:
    return service.queue_roadmap_generation(session_id)
