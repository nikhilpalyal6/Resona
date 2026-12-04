"""Centralized MongoDB Atlas async driver manager using PyMongo AsyncMongoClient."""

import logging
from typing import Any

from fastapi import HTTPException, status
from pymongo import ASCENDING, DESCENDING, AsyncMongoClient
from pymongo.asynchronous.database import AsyncDatabase
from pymongo.errors import PyMongoError

from app.core.config import Settings, get_settings

logger = logging.getLogger("voxshift.mongodb")

USERS_COLLECTION = "users"
VOICE_PROFILES_COLLECTION = "voice_profiles"
CONVERSION_SESSIONS_COLLECTION = "conversion_sessions"


class MongoDBManager:
    """Manages a single AsyncMongoClient lifecycle and database indexes."""

    def __init__(self) -> None:
        self.client: AsyncMongoClient[dict[str, Any]] | None = None
        self.database: AsyncDatabase[dict[str, Any]] | None = None
        self._indexes_ready: bool = False

    async def connect(self, settings: Settings | None = None) -> bool:
        """Initialize the MongoDB client, verify connectivity, and create indexes."""
        active_settings = settings or get_settings()
        if not active_settings.MONGODB_URI:
            logger.warning("MONGODB_URI is not configured; MongoDB connection skipped.")
            self.client = None
            self.database = None
            self._indexes_ready = False
            return False

        await self.close()

        client: AsyncMongoClient[dict[str, Any]] = AsyncMongoClient(
            active_settings.MONGODB_URI,
            serverSelectionTimeoutMS=5000,
            connectTimeoutMS=5000,
            tz_aware=True,
        )
        self.client = client
        self.database = client[active_settings.resolved_database_name]

        try:
            await client.admin.command("ping")
            await self.ensure_indexes()
            logger.info(
                "Connected to MongoDB database '%s'.",
                active_settings.resolved_database_name,
            )
            return True
        except PyMongoError as exc:
            logger.warning("MongoDB connection check failed: %s", exc.__class__.__name__)
            return False

    async def ensure_indexes(self) -> None:
        """Create required unique and query indexes across VoxShift collections."""
        if self.database is None or self._indexes_ready:
            return

        users = self.database[USERS_COLLECTION]
        await users.create_index(
            [("firebase_uid", ASCENDING)],
            unique=True,
            name="uq_users_firebase_uid",
        )
        await users.create_index(
            [("email", ASCENDING)],
            unique=True,
            name="uq_users_email",
        )
        await users.create_index(
            [("is_active", ASCENDING), ("created_at", DESCENDING)],
            name="ix_users_active_created",
        )

        voice_profiles = self.database[VOICE_PROFILES_COLLECTION]
        await voice_profiles.create_index(
            [("user_id", ASCENDING), ("created_at", DESCENDING)],
            name="ix_voice_profiles_user_created",
        )
        await voice_profiles.create_index(
            [("status", ASCENDING)],
            name="ix_voice_profiles_status",
        )

        conversion_sessions = self.database[CONVERSION_SESSIONS_COLLECTION]
        await conversion_sessions.create_index(
            [("user_id", ASCENDING), ("created_at", DESCENDING)],
            name="ix_conversion_sessions_user_created",
        )
        await conversion_sessions.create_index(
            [("voice_profile_id", ASCENDING)],
            name="ix_conversion_sessions_voice_profile",
        )
        await conversion_sessions.create_index(
            [("processing_status", ASCENDING)],
            name="ix_conversion_sessions_status",
        )

        self._indexes_ready = True

    async def check_health(self, settings: Settings | None = None) -> tuple[bool, str]:
        """Verify live MongoDB Atlas reachability without leaking credentials."""
        active_settings = settings or get_settings()
        if not active_settings.MONGODB_URI:
            return False, "Database is not configured."

        if self.client is None or self.database is None:
            connected = await self.connect(active_settings)
            if not connected:
                return False, "Database is unreachable."
            return True, "Database connection is healthy."

        try:
            await self.client.admin.command("ping")
            if not self._indexes_ready:
                await self.ensure_indexes()
            return True, "Database connection is healthy."
        except PyMongoError as exc:
            logger.warning("MongoDB health ping failed: %s", exc.__class__.__name__)
            return False, "Database is unreachable."

    async def close(self) -> None:
        """Close the MongoDB client cleanly on application shutdown."""
        if self.client is not None:
            await self.client.close()
        self.client = None
        self.database = None
        self._indexes_ready = False


mongo_manager = MongoDBManager()


async def get_database() -> AsyncDatabase[dict[str, Any]]:
    """FastAPI dependency returning the active MongoDB database handle."""
    if mongo_manager.database is None:
        connected = await mongo_manager.connect()
        if not connected or mongo_manager.database is None:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Database service is currently unavailable.",
            )
    return mongo_manager.database
