from typing import Optional
from pymongo import ASCENDING, DESCENDING, MongoClient
from pymongo.database import Database
from pymongo.errors import PyMongoError

from app.core.config import settings


class MongoManager:
    """Manages the PyMongo client and database collections."""

    def __init__(self) -> None:
        self._client: Optional[MongoClient] = None
        self._db: Optional[Database] = None

    def connect(self) -> Database:
        if self._client is None:
            self._client = MongoClient(
                settings.mongodb_uri,
                serverSelectionTimeoutMS=5000,
                connectTimeoutMS=5000,
            )
            self._db = self._client[settings.mongodb_database]
            self._ensure_indexes()
        return self._db

    def _ensure_indexes(self) -> None:
        if self._db is None:
            return
        try:
            # Users
            self._db["users"].create_index([("email", ASCENDING)], unique=True)

            # Profiles (1-to-1 with user)
            self._db["profiles"].create_index([("user_id", ASCENDING)], unique=True)

            # Lifestyle records: allow multiple timestamped category records per day.
            # Drop legacy unique (user_id, date) index if it exists from v1.
            existing_indexes = self._db["lifestyle_records"].index_information()
            for idx_name, idx_meta in existing_indexes.items():
                if idx_meta.get("unique") and idx_meta.get("key") == [
                    ("user_id", 1),
                    ("date", -1),
                ]:
                    self._db["lifestyle_records"].drop_index(idx_name)

            self._db["lifestyle_records"].create_index(
                [("user_id", ASCENDING), ("recorded_at", DESCENDING)]
            )
            self._db["lifestyle_records"].create_index(
                [("user_id", ASCENDING), ("date", DESCENDING), ("category", ASCENDING)]
            )
            self._db["lifestyle_records"].create_index(
                [("user_id", ASCENDING), ("submission_token", ASCENDING)],
                sparse=True,
            )

            # Measurements, analysis history, and AI conversations
            self._db["measurement_history"].create_index(
                [("user_id", ASCENDING), ("recorded_at", ASCENDING)]
            )
            self._db["analysis_history"].create_index(
                [("user_id", ASCENDING), ("created_at", DESCENDING)]
            )
            self._db["ai_conversations"].create_index(
                [("user_id", ASCENDING), ("updated_at", DESCENDING)]
            )
        except PyMongoError:
            pass

    def get_db(self) -> Database:
        if self._db is None:
            return self.connect()
        return self._db

    def ping(self) -> bool:
        try:
            db = self.get_db()
            db.command("ping")
            return True
        except PyMongoError:
            return False

    def close(self) -> None:
        if self._client is not None:
            self._client.close()
            self._client = None
            self._db = None


mongo_manager = MongoManager()


def get_database() -> Database:
    """Return the active MongoDB database instance."""
    return mongo_manager.get_db()
