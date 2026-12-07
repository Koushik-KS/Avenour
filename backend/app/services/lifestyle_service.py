from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from bson import ObjectId
from bson.errors import InvalidId
from pymongo.database import Database

from app.models.serializers import serialize_doc
from app.schemas.lifestyle import (
    LifestyleRecordCreate,
    LifestyleRecordUpdate,
    _validate_category_values,
)


class RecordNotFoundError(Exception):
    """Raised when a lifestyle record cannot be found for the authenticated user."""


class InvalidRecordIdError(Exception):
    """Raised when the provided record ID is malformed."""


def _now_utc() -> datetime:
    return datetime.now(timezone.utc)


def create_lifestyle_record(
    db: Database, user_id: str, payload: LifestyleRecordCreate
) -> Dict[str, Any]:
    if payload.submission_token:
        by_token = db["lifestyle_records"].find_one(
            {
                "user_id": user_id,
                "submission_token": payload.submission_token,
            }
        )
        if by_token:
            return serialize_doc(by_token)

    now = _now_utc()
    date_part = payload.recorded_at[:10]
    doc = {
        "user_id": user_id,
        "category": payload.category,
        "date": date_part,
        "recorded_at": payload.recorded_at,
        "values": payload.values,
        "notes": payload.notes,
        "submission_token": payload.submission_token,
        "created_at": now,
        "updated_at": now,
    }

    res = db["lifestyle_records"].insert_one(doc)
    created = db["lifestyle_records"].find_one({"_id": res.inserted_id})
    return serialize_doc(created)


def list_lifestyle_records(
    db: Database,
    user_id: str,
    category: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    limit: int = 200,
) -> List[Dict[str, Any]]:
    query: Dict[str, Any] = {"user_id": user_id}
    if category:
        query["category"] = category

    date_filter: Dict[str, str] = {}
    if start_date:
        date_filter["$gte"] = start_date
    if end_date:
        date_filter["$lte"] = end_date
    if date_filter:
        query["date"] = date_filter

    cursor = (
        db["lifestyle_records"]
        .find(query)
        .sort([("recorded_at", -1), ("created_at", -1)])
        .limit(limit)
    )
    return [serialize_doc(doc) for doc in cursor]


def get_lifestyle_record(
    db: Database, user_id: str, record_id: str
) -> Dict[str, Any]:
    try:
        oid = ObjectId(record_id)
    except InvalidId as exc:
        raise InvalidRecordIdError("Invalid lifestyle record ID.") from exc

    doc = db["lifestyle_records"].find_one({"_id": oid, "user_id": user_id})
    if not doc:
        raise RecordNotFoundError("Lifestyle record not found.")
    return serialize_doc(doc)


def update_lifestyle_record(
    db: Database,
    user_id: str,
    record_id: str,
    payload: LifestyleRecordUpdate,
) -> Dict[str, Any]:
    try:
        oid = ObjectId(record_id)
    except InvalidId as exc:
        raise InvalidRecordIdError("Invalid lifestyle record ID.") from exc

    existing = db["lifestyle_records"].find_one({"_id": oid, "user_id": user_id})
    if not existing:
        raise RecordNotFoundError("Lifestyle record not found.")

    target_category = payload.category or existing["category"]
    update_fields: Dict[str, Any] = {
        "category": target_category,
        "updated_at": _now_utc(),
    }

    if payload.recorded_at is not None:
        update_fields["recorded_at"] = payload.recorded_at
        update_fields["date"] = payload.recorded_at[:10]

    if payload.values is not None:
        update_fields["values"] = _validate_category_values(
            target_category, payload.values
        )

    if payload.notes is not None:
        update_fields["notes"] = payload.notes.strip() or None

    db["lifestyle_records"].update_one(
        {"_id": oid, "user_id": user_id},
        {"$set": update_fields},
    )
    updated = db["lifestyle_records"].find_one({"_id": oid, "user_id": user_id})
    return serialize_doc(updated)


def delete_lifestyle_record(
    db: Database, user_id: str, record_id: str
) -> None:
    try:
        oid = ObjectId(record_id)
    except InvalidId as exc:
        raise InvalidRecordIdError("Invalid lifestyle record ID.") from exc

    result = db["lifestyle_records"].delete_one({"_id": oid, "user_id": user_id})
    if result.deleted_count == 0:
        raise RecordNotFoundError("Lifestyle record not found.")
