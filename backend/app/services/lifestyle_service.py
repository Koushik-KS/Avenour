from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from bson import ObjectId
from bson.errors import InvalidId
from pymongo.database import Database
from pymongo.errors import DuplicateKeyError

from app.models.serializers import serialize_doc
from app.schemas.lifestyle import LifestyleRecordCreate, LifestyleRecordUpdate


class DuplicateRecordError(Exception):
    """Raised when a record already exists for the same user and date."""


class RecordNotFoundError(Exception):
    """Raised when a lifestyle record cannot be found."""


class InvalidRecordIdError(Exception):
    """Raised when the provided record ID is malformed."""


def _now_utc() -> datetime:
    return datetime.now(timezone.utc)


def create_lifestyle_record(
    db: Database, payload: LifestyleRecordCreate
) -> Dict[str, Any]:
    # Idempotency check for double-click / accidental re-submission with the same token
    if payload.submission_token:
        by_token = db["lifestyle_records"].find_one(
            {
                "user_id": payload.user_id,
                "submission_token": payload.submission_token,
            }
        )
        if by_token:
            return serialize_doc(by_token)

    existing_for_date = db["lifestyle_records"].find_one(
        {"user_id": payload.user_id, "date": payload.date}
    )
    if existing_for_date:
        raise DuplicateRecordError(
            f"A lifestyle record already exists for {payload.date}. Please edit the existing record."
        )

    now = _now_utc()
    doc = {
        "user_id": payload.user_id,
        "date": payload.date,
        "nutrition": [item.model_dump() for item in payload.nutrition],
        "physical_activities": [
            item.model_dump() for item in payload.physical_activities
        ],
        "movement": payload.movement.model_dump(),
        "sitting": payload.sitting.model_dump(),
        "sleep": payload.sleep.model_dump(),
        "mental_wellness": payload.mental_wellness.model_dump(),
        "additional_info": payload.additional_info.model_dump(),
        "submission_token": payload.submission_token,
        "created_at": now,
        "updated_at": now,
    }

    try:
        res = db["lifestyle_records"].insert_one(doc)
    except DuplicateKeyError as exc:
        raise DuplicateRecordError(
            f"A lifestyle record already exists for {payload.date}."
        ) from exc

    created = db["lifestyle_records"].find_one({"_id": res.inserted_id})
    return serialize_doc(created)


def list_lifestyle_records(
    db: Database,
    user_id: str = "default-user",
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    limit: int = 100,
) -> List[Dict[str, Any]]:
    query: Dict[str, Any] = {"user_id": user_id}
    date_filter: Dict[str, str] = {}
    if start_date:
        date_filter["$gte"] = start_date
    if end_date:
        date_filter["$lte"] = end_date
    if date_filter:
        query["date"] = date_filter

    cursor = db["lifestyle_records"].find(query).sort("date", -1).limit(limit)
    return [serialize_doc(doc) for doc in cursor]


def get_lifestyle_record(db: Database, record_id: str) -> Dict[str, Any]:
    try:
        oid = ObjectId(record_id)
    except InvalidId as exc:
        raise InvalidRecordIdError("Invalid lifestyle record ID") from exc

    doc = db["lifestyle_records"].find_one({"_id": oid})
    if not doc:
        raise RecordNotFoundError("Lifestyle record not found")
    return serialize_doc(doc)


def update_lifestyle_record(
    db: Database, record_id: str, payload: LifestyleRecordUpdate
) -> Dict[str, Any]:
    try:
        oid = ObjectId(record_id)
    except InvalidId as exc:
        raise InvalidRecordIdError("Invalid lifestyle record ID") from exc

    existing = db["lifestyle_records"].find_one({"_id": oid})
    if not existing:
        raise RecordNotFoundError("Lifestyle record not found")

    update_fields: Dict[str, Any] = {"updated_at": _now_utc()}

    if payload.date is not None and payload.date != existing["date"]:
        conflict = db["lifestyle_records"].find_one(
            {
                "user_id": existing["user_id"],
                "date": payload.date,
                "_id": {"$ne": oid},
            }
        )
        if conflict:
            raise DuplicateRecordError(
                f"Another lifestyle record already exists for {payload.date}."
            )
        update_fields["date"] = payload.date

    if payload.nutrition is not None:
        update_fields["nutrition"] = [item.model_dump() for item in payload.nutrition]
    if payload.physical_activities is not None:
        update_fields["physical_activities"] = [
            item.model_dump() for item in payload.physical_activities
        ]
    if payload.movement is not None:
        update_fields["movement"] = payload.movement.model_dump()
    if payload.sitting is not None:
        update_fields["sitting"] = payload.sitting.model_dump()
    if payload.sleep is not None:
        update_fields["sleep"] = payload.sleep.model_dump()
    if payload.mental_wellness is not None:
        update_fields["mental_wellness"] = payload.mental_wellness.model_dump()
    if payload.additional_info is not None:
        update_fields["additional_info"] = payload.additional_info.model_dump()

    db["lifestyle_records"].update_one({"_id": oid}, {"$set": update_fields})
    updated = db["lifestyle_records"].find_one({"_id": oid})
    return serialize_doc(updated)


def delete_lifestyle_record(db: Database, record_id: str) -> None:
    try:
        oid = ObjectId(record_id)
    except InvalidId as exc:
        raise InvalidRecordIdError("Invalid lifestyle record ID") from exc

    result = db["lifestyle_records"].delete_one({"_id": oid})
    if result.deleted_count == 0:
        raise RecordNotFoundError("Lifestyle record not found")
