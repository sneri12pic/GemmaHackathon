from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes.documents import router as documents_router
from app.routes.health import router as health_router
from app.routes.onboarding import router as onboarding_router

app = FastAPI(title="Gemma Study Companion API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:8081", "http://localhost:19006"],
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT"],
    allow_headers=["Content-Type", "Authorization"],
)
app.include_router(documents_router, prefix="/api/v1")
app.include_router(health_router, prefix="/api/v1")
app.include_router(onboarding_router, prefix="/api/v1")
