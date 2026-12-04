"""Standardized response helpers for deferred Phase 3+ endpoints."""

from fastapi import HTTPException, status


def not_implemented_response(feature: str, planned_phase: str = "Phase 3") -> HTTPException:
    """Return a consistent 501 Not Implemented exception for deferred endpoints."""
    return HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail={
            "error": "not_implemented",
            "message": f"{feature} is not implemented yet. Planned for {planned_phase}.",
            "planned_phase": planned_phase,
        },
    )
