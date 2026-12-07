from datetime import datetime, timezone
from typing import Any, Dict, Tuple
from bson import ObjectId
from pymongo.database import Database
from pymongo.errors import DuplicateKeyError

from app.core.security import create_access_token, hash_password, verify_password
from app.models.serializers import serialize_doc
from app.schemas.auth import (
    ChangePasswordRequest,
    DeleteAccountRequest,
    LoginRequest,
    RegisterRequest,
)
from app.schemas.profile import BodyBaseline, LifestyleBaseline, PersonalInfo, ProfileSettings


class EmailAlreadyExistsError(Exception):
    """Raised when registering with an email already in use."""


class InvalidCredentialsError(Exception):
    """Raised when email/password verification fails."""


class InvalidConfirmationError(Exception):
    """Raised when account deletion confirmation fails."""


def _now_utc() -> datetime:
    return datetime.now(timezone.utc)


def register_user(
    db: Database, payload: RegisterRequest
) -> Tuple[Dict[str, Any], str]:
    now = _now_utc()
    existing = db["users"].find_one({"email": payload.email})
    if existing:
        raise EmailAlreadyExistsError(
            "An account with this email address already exists."
        )

    user_doc = {
        "full_name": payload.full_name,
        "email": payload.email,
        "password_hash": hash_password(payload.password),
        "created_at": now,
        "updated_at": now,
    }

    try:
        res = db["users"].insert_one(user_doc)
    except DuplicateKeyError as exc:
        raise EmailAlreadyExistsError(
            "An account with this email address already exists."
        ) from exc

    user_id = str(res.inserted_id)

    # Initialize user-scoped profile & preferences immediately
    db["profiles"].insert_one(
        {
            "user_id": user_id,
            "personal_info": PersonalInfo(name=payload.full_name).model_dump(),
            "body_baseline": BodyBaseline().model_dump(),
            "lifestyle_baseline": LifestyleBaseline().model_dump(),
            "settings": ProfileSettings().model_dump(),
            "created_at": now,
            "updated_at": now,
        }
    )

    created_user = db["users"].find_one(
        {"_id": res.inserted_id}, {"password_hash": 0}
    )
    token = create_access_token(user_id=user_id, email=payload.email)
    return serialize_doc(created_user), token


def authenticate_user(
    db: Database, payload: LoginRequest
) -> Tuple[Dict[str, Any], str]:
    user_doc = db["users"].find_one({"email": payload.email})
    if not user_doc or not verify_password(
        payload.password, user_doc.get("password_hash", "")
    ):
        raise InvalidCredentialsError("Invalid email or password.")

    user_id = str(user_doc["_id"])
    token = create_access_token(user_id=user_id, email=user_doc["email"])
    safe_user = serialize_doc(
        {k: v for k, v in user_doc.items() if k != "password_hash"}
    )
    return safe_user, token


def change_user_password(
    db: Database, user_id: str, payload: ChangePasswordRequest
) -> None:
    oid = ObjectId(user_id)
    user_doc = db["users"].find_one({"_id": oid})
    if not user_doc or not verify_password(
        payload.current_password, user_doc.get("password_hash", "")
    ):
        raise InvalidCredentialsError("Current password is incorrect.")

    db["users"].update_one(
        {"_id": oid},
        {
            "$set": {
                "password_hash": hash_password(payload.new_password),
                "updated_at": _now_utc(),
            }
        },
    )


def delete_user_account(
    db: Database, user_id: str, payload: DeleteAccountRequest
) -> None:
    if payload.confirmation_text.strip().upper() != "DELETE":
        raise InvalidConfirmationError('Type "DELETE" to confirm account removal.')

    oid = ObjectId(user_id)
    user_doc = db["users"].find_one({"_id": oid})
    if not user_doc or not verify_password(
        payload.password, user_doc.get("password_hash", "")
    ):
        raise InvalidCredentialsError("Password verification failed.")

    # Delete all user-scoped records cleanly
    db["lifestyle_records"].delete_many({"user_id": user_id})
    db["measurement_history"].delete_many({"user_id": user_id})
    db["analysis_history"].delete_many({"user_id": user_id})
    db["ai_conversations"].delete_many({"user_id": user_id})
    db["profiles"].delete_many({"user_id": user_id})
    db["users"].delete_one({"_id": oid})
