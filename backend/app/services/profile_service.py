from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from bson import ObjectId
from bson.errors import InvalidId
from pymongo.database import Database

from app.models.serializers import serialize_doc
from app.schemas.profile import (
    BodyBaseline,
    LifestyleBaseline,
    MeasurementCreateRequest,
    MeasurementUpdateRequest,
    PersonalInfo,
    ProfileSettings,
    ProfileUpsertRequest,
)


class MeasurementNotFoundError(Exception):
    """Raised when a measurement entry is missing or belongs to another user."""


class InvalidMeasurementIdError(Exception):
    """Raised when the measurement ID format is invalid."""


def _now_utc() -> datetime:
    return datetime.now(timezone.utc)


def get_profile(
    db: Database, user_id: str, email: Optional[str] = None, full_name: Optional[str] = None
) -> Dict[str, Any]:
    doc = db["profiles"].find_one({"user_id": user_id})
    if not doc:
        return {
            "id": None,
            "user_id": user_id,
            "email": email,
            "exists": False,
            "personal_info": PersonalInfo(name=full_name or "Avenour Member").model_dump(),
            "body_baseline": BodyBaseline().model_dump(),
            "lifestyle_baseline": LifestyleBaseline().model_dump(),
            "settings": ProfileSettings().model_dump(),
            "created_at": None,
            "updated_at": None,
        }
    serialized = serialize_doc(doc)
    serialized["exists"] = True
    if email:
        serialized["email"] = email
    return serialized


def upsert_profile(
    db: Database,
    user_id: str,
    payload: ProfileUpsertRequest,
    email: Optional[str] = None,
) -> Dict[str, Any]:
    now = _now_utc()
    existing = db["profiles"].find_one({"user_id": user_id})

    doc_data = {
        "user_id": user_id,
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

    # Keep user's display name synchronized in users collection
    try:
        db["users"].update_one(
            {"_id": ObjectId(user_id)},
            {"$set": {"full_name": payload.personal_info.name, "updated_at": now}},
        )
    except InvalidId:
        pass

    _record_measurement_snapshot_if_needed(db, user_id, payload, existing, now)

    serialized = serialize_doc(updated)
    serialized["exists"] = True
    if email:
        serialized["email"] = email
    return serialized


def _record_measurement_snapshot_if_needed(
    db: Database,
    user_id: str,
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
            "user_id": user_id,
            "recorded_at": now.strftime("%Y-%m-%d"),
            "weight": weight,
            "height": height,
            "target_weight": target_weight,
            "measurement_units": payload.settings.measurement_units,
            "created_at": now,
            "updated_at": now,
        }
    )


def get_measurement_history(db: Database, user_id: str) -> List[Dict[str, Any]]:
    cursor = db["measurement_history"].find({"user_id": user_id}).sort("recorded_at", 1)
    return [serialize_doc(doc) for doc in cursor]


def create_measurement(
    db: Database, user_id: str, payload: MeasurementCreateRequest
) -> Dict[str, Any]:
    now = _now_utc()
    doc = {
        "user_id": user_id,
        "recorded_at": payload.recorded_at,
        "weight": payload.weight,
        "height": payload.height,
        "target_weight": payload.target_weight,
        "waist_cm": payload.waist_cm,
        "chest_cm": payload.chest_cm,
        "arm_cm": payload.arm_cm,
        "thigh_cm": payload.thigh_cm,
        "notes": payload.notes.strip() if payload.notes else None,
        "measurement_units": payload.measurement_units,
        "created_at": now,
        "updated_at": now,
    }
    res = db["measurement_history"].insert_one(doc)
    created = db["measurement_history"].find_one({"_id": res.inserted_id})

    # Also update current baseline weight/height on profile if provided
    profile_updates: Dict[str, Any] = {"updated_at": now}
    if payload.weight is not None:
        profile_updates["body_baseline.current_weight"] = payload.weight
    if payload.height is not None:
        profile_updates["body_baseline.height"] = payload.height
    if payload.target_weight is not None:
        profile_updates["body_baseline.target_weight"] = payload.target_weight
    db["profiles"].update_one({"user_id": user_id}, {"$set": profile_updates})

    return serialize_doc(created)


def update_measurement(
    db: Database, user_id: str, measurement_id: str, payload: MeasurementUpdateRequest
) -> Dict[str, Any]:
    try:
        oid = ObjectId(measurement_id)
    except InvalidId as exc:
        raise InvalidMeasurementIdError("Invalid measurement ID.") from exc

    existing = db["measurement_history"].find_one({"_id": oid, "user_id": user_id})
    if not existing:
        raise MeasurementNotFoundError("Body measurement record not found.")

    updates: Dict[str, Any] = {"updated_at": _now_utc()}
    for field in (
        "recorded_at",
        "weight",
        "height",
        "target_weight",
        "waist_cm",
        "chest_cm",
        "arm_cm",
        "thigh_cm",
        "notes",
        "measurement_units",
    ):
        val = getattr(payload, field)
        if val is not None:
            updates[field] = val.strip() if isinstance(val, str) else val

    db["measurement_history"].update_one(
        {"_id": oid, "user_id": user_id}, {"$set": updates}
    )
    updated = db["measurement_history"].find_one({"_id": oid, "user_id": user_id})
    return serialize_doc(updated)


def delete_measurement(db: Database, user_id: str, measurement_id: str) -> None:
    try:
        oid = ObjectId(measurement_id)
    except InvalidId as exc:
        raise InvalidMeasurementIdError("Invalid measurement ID.") from exc

    res = db["measurement_history"].delete_one({"_id": oid, "user_id": user_id})
    if res.deleted_count == 0:
        raise MeasurementNotFoundError("Body measurement record not found.")
