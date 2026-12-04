"""Protected Horizon analytics routes (deferred to Phase 5)."""

from fastapi import APIRouter, Depends

from app.api.dependencies import get_current_user
from app.schemas.user import UserPublic
from app.utils.responses import not_implemented_response

router = APIRouter(prefix="/horizon", tags=["Horizon"])


@router.get("/overview", summary="Get Horizon usage and consent metrics (Phase 5)")
async def get_horizon_overview(current_user: UserPublic = Depends(get_current_user)):
    """Horizon telemetry and consent summary deferred to Phase 5."""
    _ = current_user
    raise not_implemented_response("Horizon analytics overview", "Phase 5")


@router.get("/activity", summary="Get Horizon audit activity feed (Phase 5)")
async def get_horizon_activity(current_user: UserPublic = Depends(get_current_user)):
    """Horizon activity audit feed deferred to Phase 5."""
    _ = current_user
    raise not_implemented_response("Horizon activity feed", "Phase 5")
