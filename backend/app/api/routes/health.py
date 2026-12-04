"""Health and MongoDB readiness endpoints for Resona."""

from datetime import datetime, timezone

from fastapi import APIRouter, status
from fastapi.responses import JSONResponse

from app.core.config import get_settings
from app.db.mongodb import mongo_manager

router = APIRouter(prefix="/health", tags=["Health"])


@router.get("", summary="Check API service health")
def health_check() -> dict[str, str]:
    """Return backend service health metadata without touching external dependencies."""
    settings = get_settings()
    return {
        "status": "ok",
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "environment": settings.ENVIRONMENT,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@router.get("/database", summary="Check MongoDB Atlas connectivity")
async def database_health_check() -> JSONResponse:
    """Verify live MongoDB Atlas reachability via admin ping."""
    is_healthy, detail = await mongo_manager.check_health()
    if is_healthy:
        return JSONResponse(
            status_code=status.HTTP_200_OK,
            content={
                "status": "ok",
                "database": "mongodb",
                "state": "reachable",
                "detail": detail,
            },
        )
    return JSONResponse(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        content={
            "status": "error",
            "database": "mongodb",
            "state": "unreachable",
            "detail": detail,
        },
    )
