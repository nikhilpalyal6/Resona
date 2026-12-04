"""Aggregated API router."""

from fastapi import APIRouter

from app.api.routes import auth, converter, health, horizon, voices

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(voices.router)
api_router.include_router(converter.router)
api_router.include_router(horizon.router)
