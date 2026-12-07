from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from pymongo.database import Database

from app.models.serializers import serialize_doc
from app.schemas.profile import (
    BodyBaseline,
    LifestyleBaseline,
    PersonalInfo,
    ProfileSettings,
    ProfileUpsertRequest,
)


def _now_utc() -> datetime:
    return datetime.now(timezone.utc)


def get_profile(db: Database, user_id: str = "default-user") -> Dict[str, Any]:
    doc = db["profiles"].find_one({"user_id": user_id})
    if not doc:
        return {
            "id": None,
            "user_id": user_id,
            "exists": False,
            "personal_info": PersonalInfo(name="Guest User").model_dump(),
            "body_baseline": BodyBaseline().model_dump(),
            "lifestyle_baseline": LifestyleBaseline().model_dump(),
            "settings": ProfileSettings().model_dump(),
            "created_at": None,
            "updated_at": None,
        }
    serialized = serialize_doc(doc)
    serialized["exists"] = True
    return serialized


def upsert_profile(db: Database, payload: ProfileUpsertRequest) -> Dict[str, Any]:
    now = _now_utc()
    existing = db["profiles"].find_one({"user_id": payload.user_id})

    doc_data = {
        "user_id": payload.user_id,
        "personal_info": payload.personal_info.model_dump(),
        "body_baseline": payload.body_baseline.model_dump(),
        "lifestyle_baseline": payload.lifestyle_baseline.model_dump(),
        "settings": payload.settings.model_dump(),
        "updated_at": now,
    }

    if existing:
        db["profiles"].update_one({"_id": existing["_id"]}, {"$set": doc_data})
        updated = db["profiles"].find_one({"_id": existing["_id"]})
    else:
        doc_data["created_at"] = now
        result = db["profiles"].insert_one(doc_data)
        updated = db["profiles"].find_one({"_id": result.inserted_id})

    # Record body baseline measurement snapshot if weight or height is provided and changed.
    _record_measurement_snapshot_if_needed(db, payload, existing, now)

    serialized = serialize_doc(updated)
    serialized["exists"] = True
    return serialized


def _record_measurement_snapshot_if_needed(
    db: Database,
    payload: ProfileUpsertRequest,
    existing: Optional[Dict[str, Any]],
    now: datetime,
) -> None:
    weight = payload.body_baseline.current_weight
    height = payload.body_baseline.height
    target_weight = payload.body_baseline.target_weight

    if weight is None and height is None:
        return

    if existing:
        prev_body = existing.get("body_baseline", {})
        if (
            prev_body.get("current_weight") == weight
            and prev_body.get("height") == height
            and prev_body.get("target_weight") == target_weight
        ):
            return

    db["measurement_history"].insert_one(
        {
            "user_id": payload.user_id,
            "recorded_at": now.isoformat(),
            "weight": weight,
            "height": height,
            "target_weight": target_weight,
            "measurement_units": payload.settings.measurement_units,
        }
    )


def get_measurement_history(
    db: Database,
    user_id: str = "default-user",
) -> List[Dict[str, Any]]:
    cursor = db["measurement_history"].find({"user_id": user_id}).sort("recorded_at", 1)
    return [serialize_doc(doc) for doc in cursor]
