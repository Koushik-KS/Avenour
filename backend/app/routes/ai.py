from fastapi import APIRouter, Depends, HTTPException, status
from pymongo.database import Database

from app.core.database import get_database
from app.schemas.analysis import AIChatRequest, AIChatResponse
from app.services.analytics_service import compute_lifestyle_aggregates
from app.services.gemini_service import (
    EDUCATIONAL_DISCLAIMER,
    GeminiUnavailableError,
    generate_ai_chat_reply,
)
from app.services.lifestyle_service import list_lifestyle_records
from app.services.profile_service import get_profile

router = APIRouter(prefix="/api/ai", tags=["AI Assistant"])


@router.post("/chat", response_model=AIChatResponse)
def ai_chat(
    payload: AIChatRequest,
    db: Database = Depends(get_database),
):
    profile = get_profile(db, user_id=payload.user_id)
    settings_flags = profile.get("settings", {})
    share_profile = settings_flags.get("share_profile_with_ai", True)
    share_lifestyle = settings_flags.get("share_lifestyle_with_ai", True)

    profile_context = None
    if share_profile and profile.get("exists"):
        profile_context = {
            "name": profile.get("personal_info", {}).get("name"),
            "age": profile.get("personal_info", {}).get("age"),
            "body_baseline": profile.get("body_baseline"),
            "lifestyle_baseline": profile.get("lifestyle_baseline"),
            "measurement_units": settings_flags.get("measurement_units", "metric"),
        }

    lifestyle_summary = {"available": False}
    if share_lifestyle:
        recent_records = list_lifestyle_records(db, user_id=payload.user_id, limit=7)
        if recent_records:
            lifestyle_summary = {
                "available": True,
                "latest_record_date": recent_records[0]["date"],
                "recent_7_day_aggregates": compute_lifestyle_aggregates(recent_records),
            }

    try:
        reply = generate_ai_chat_reply(
            user_message=payload.message,
            page_context=payload.page_context,
            page_path=payload.page_path,
            profile_context=profile_context,
            recent_lifestyle_summary=lifestyle_summary,
            history=[item.model_dump() for item in payload.history],
        )
    except GeminiUnavailableError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc

    return AIChatResponse(
        reply=reply,
        ai_generated=True,
        context_used={
            "page_context": payload.page_context,
            "profile_included": profile_context is not None,
            "lifestyle_included": bool(lifestyle_summary.get("available")),
        },
        disclaimer=EDUCATIONAL_DISCLAIMER,
    )
