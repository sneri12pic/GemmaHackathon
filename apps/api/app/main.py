from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.ai.model_router import build_roadmap_provider
from app.core.config import Settings, get_settings
from app.core.errors import AppError
from app.repositories.sqlite_repository import SQLiteRepository
from app.routes.documents import router as documents_router
from app.routes.health import router as health_router
from app.routes.onboarding import router as onboarding_router
from app.routes.roadmaps import router as roadmaps_router
from app.services.document_service import DocumentService
from app.services.onboarding_service import OnboardingService


def create_app(settings: Settings | None = None) -> FastAPI:
    application_settings = settings or get_settings()
    repository = SQLiteRepository(application_settings.database_path)

    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        # Jobs interrupted by a restart are safe to retry via this idempotent pass.
        for job_id in repository.list_pending_generation_ids():
            application.state.onboarding_service.run_generation(job_id)
        yield

    application = FastAPI(title="Gemma Study Companion API", version="0.2.0", lifespan=lifespan)
    application.state.settings = application_settings
    application.state.repository = repository
    application.state.document_service = DocumentService(
        repository, application_settings.upload_directory, application_settings.max_upload_bytes
    )
    application.state.onboarding_service = OnboardingService(repository, build_roadmap_provider(application_settings))
    application.add_middleware(
        CORSMiddleware,
        allow_origins=application_settings.cors_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "PUT", "OPTIONS"],
        allow_headers=["Content-Type", "Authorization"],
    )

    @application.exception_handler(AppError)
    async def app_error_handler(_: Request, exception: AppError) -> JSONResponse:
        return JSONResponse(
            status_code=exception.status_code,
            content={"error": {"code": exception.code, "message": exception.message, "details": exception.details}},
        )

    @application.exception_handler(RequestValidationError)
    async def validation_error_handler(_: Request, exception: RequestValidationError) -> JSONResponse:
        details = [
            {"location": list(error["loc"]), "message": error["msg"], "type": error["type"]}
            for error in exception.errors()
        ]
        return JSONResponse(
            status_code=422,
            content={
                "error": {"code": "VALIDATION_ERROR", "message": "Request validation failed.", "details": details}
            },
        )

    application.include_router(documents_router, prefix="/api/v1")
    application.include_router(health_router, prefix="/api/v1")
    application.include_router(onboarding_router, prefix="/api/v1")
    application.include_router(roadmaps_router, prefix="/api/v1")
    return application


app = create_app()
