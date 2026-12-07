from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple
from bson import ObjectId
from bson.errors import InvalidId
from pymongo.database import Database

from app.models.serializers import serialize_doc
from app.services.analytics_service import compute_lifestyle_aggregates
from app.services.gemini_service import generate_ai_chat_reply
from app.services.lifestyle_service import list_lifestyle_records
from app.services.profile_service import get_measurement_history, get_profile


class ConversationNotFoundError(Exception):
    """Raised when an AI conversation does not exist or belongs to another user."""


class InvalidConversationIdError(Exception):
    """Raised when the conversation ID is malformed."""


def _now_utc() -> datetime:
    return datetime.now(timezone.utc)


def _derive_title(message: str) -> str:
    cleaned = " ".join(message.strip().split())
    if len(cleaned) <= 48:
        return cleaned or "New Conversation"
    return cleaned[:45] + "..."


def _build_user_ai_context(
    db: Database, user_id: str, email: Optional[str] = None
) -> Tuple[Optional[Dict[str, Any]], Dict[str, Any], Optional[List[Dict[str, Any]]]]:
    profile = get_profile(db, user_id=user_id, email=email)
    settings_flags = profile.get("settings", {})
    share_profile = settings_flags.get("share_profile_with_ai", True)
    share_lifestyle = settings_flags.get("share_lifestyle_with_ai", True)

    profile_context = None
    measurement_context = None
    if share_profile and profile.get("exists"):
        profile_context = {
            "name": profile.get("personal_info", {}).get("name"),
            "age": profile.get("personal_info", {}).get("age"),
            "body_baseline": profile.get("body_baseline"),
            "lifestyle_baseline": profile.get("lifestyle_baseline"),
            "measurement_units": settings_flags.get("measurement_units", "metric"),
        }
        measurements = get_measurement_history(db, user_id=user_id)
        if measurements:
            measurement_context = measurements[-5:]

    lifestyle_summary: Dict[str, Any] = {"available": False}
    if share_lifestyle:
        recent_records = list_lifestyle_records(db, user_id=user_id, limit=60)
        if recent_records:
            lifestyle_summary = {
                "available": True,
                "latest_record_date": recent_records[0]["date"],
                "recent_aggregates": compute_lifestyle_aggregates(recent_records),
                "recent_entries_sample": [
                    {
                        "category": r.get("category"),
                        "recorded_at": r.get("recorded_at"),
                        "values": r.get("values"),
                    }
                    for r in recent_records[:10]
                ],
            }

    return profile_context, lifestyle_summary, measurement_context


def list_conversations(db: Database, user_id: str) -> List[Dict[str, Any]]:
    cursor = db["ai_conversations"].find({"user_id": user_id}).sort("updated_at", -1)
    items = []
    for doc in cursor:
        serialized = serialize_doc(doc)
        msgs = serialized.get("messages", [])
        last_preview = msgs[-1]["content"][:80] if msgs else None
        items.append(
            {
                "id": serialized["id"],
                "user_id": serialized["user_id"],
                "title": serialized.get("title", "Conversation"),
                "page_context": serialized.get("page_context", "AI Assistant"),
                "message_count": len(msgs),
                "last_message_preview": last_preview,
                "created_at": serialized["created_at"],
                "updated_at": serialized["updated_at"],
            }
        )
    return items


def create_conversation(
    db: Database,
    user_id: str,
    title: Optional[str] = None,
    page_context: str = "AI Assistant",
) -> Dict[str, Any]:
    now = _now_utc()
    doc = {
        "user_id": user_id,
        "title": (title or "").strip() or "New Conversation",
        "page_context": page_context,
        "messages": [],
        "created_at": now,
        "updated_at": now,
    }
    res = db["ai_conversations"].insert_one(doc)
    created = db["ai_conversations"].find_one({"_id": res.inserted_id})
    return serialize_doc(created)


def get_conversation(
    db: Database, user_id: str, conversation_id: str
) -> Dict[str, Any]:
    try:
        oid = ObjectId(conversation_id)
    except InvalidId as exc:
        raise InvalidConversationIdError("Invalid conversation ID.") from exc

    doc = db["ai_conversations"].find_one({"_id": oid, "user_id": user_id})
    if not doc:
        raise ConversationNotFoundError("Conversation not found.")
    return serialize_doc(doc)


def send_message_to_conversation(
    db: Database,
    user_id: str,
    conversation_id: str,
    user_message: str,
    page_context: str,
    page_path: str,
    email: Optional[str] = None,
) -> Tuple[Dict[str, Any], str, Dict[str, Any]]:
    conv = get_conversation(db, user_id, conversation_id)
    history = conv.get("messages", [])

    profile_context, lifestyle_summary, measurement_context = _build_user_ai_context(
        db, user_id, email=email
    )

    reply = generate_ai_chat_reply(
        user_message=user_message,
        page_context=page_context,
        page_path=page_path,
        profile_context=profile_context,
        recent_lifestyle_summary=lifestyle_summary,
        measurement_context=measurement_context,
        history=history,
        db=db,
        user_id=user_id,
    )

    now = _now_utc()
    new_user_msg = {"role": "user", "content": user_message, "created_at": now}
    new_ai_msg = {"role": "assistant", "content": reply, "created_at": now}

    title = conv.get("title", "New Conversation")
    if not history and title == "New Conversation":
        title = _derive_title(user_message)

    db["ai_conversations"].update_one(
        {"_id": ObjectId(conversation_id), "user_id": user_id},
        {
            "$push": {"messages": {"$each": [new_user_msg, new_ai_msg]}},
            "$set": {
                "title": title,
                "page_context": page_context,
                "updated_at": now,
            },
        },
    )

    updated = get_conversation(db, user_id, conversation_id)
    context_used = {
        "page_context": page_context,
        "profile_included": profile_context is not None,
        "lifestyle_included": bool(lifestyle_summary.get("available")),
        "measurements_included": bool(measurement_context),
    }
    return updated, reply, context_used


def delete_conversation(
    db: Database, user_id: str, conversation_id: str
) -> None:
    try:
        oid = ObjectId(conversation_id)
    except InvalidId as exc:
        raise InvalidConversationIdError("Invalid conversation ID.") from exc

    res = db["ai_conversations"].delete_one({"_id": oid, "user_id": user_id})
    if res.deleted_count == 0:
        raise ConversationNotFoundError("Conversation not found.")
