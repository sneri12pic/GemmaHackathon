from fastapi import FastAPI

from app.routes.health import router as health_router

app = FastAPI(title="Gemma Study Companion API", version="0.1.0")
app.include_router(health_router, prefix="/api/v1")
