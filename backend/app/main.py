from contextlib import asynccontextmanager
import logging
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pymongo.errors import PyMongoError

from app.core.config import settings
from app.core.database import get_database, mongo_manager
from app.core.security import get_optional_user_id
from app.routes.ai import router as ai_router
from app.routes.auth import router as auth_router
from app.routes.dashboard import router as dashboard_router
from app.routes.insights import router as insights_router
from app.routes.lifestyle import router as lifestyle_router
from app.routes.profile import router as profile_router
from app.services.gemini_service import (
    check_gemini_connection,
    resolve_gemini_api_key,
)

logger = logging.getLogger("avenour")


@asynccontextmanager
async def lifespan(app: FastAPI):
    warnings = settings.validate_startup()
    for w in warnings:
        logger.warning(w)
    mongo_manager.connect()
    yield
    mongo_manager.close()


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="AVENOUR — Your Life. Your Body. Your Digital Twin.",
    lifespan=lifespan,
)

allowed_origins = [
    settings.frontend_url,
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(dict.fromkeys(allowed_origins)),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(PyMongoError)
async def pymongo_exception_handler(request: Request, exc: PyMongoError):
    return JSONResponse(
        status_code=503,
        content={
            "detail": (
                "Database connection error: ensure MongoDB is running at "
                f"{settings.mongodb_uri}."
            )
        },
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse(
        status_code=500,
        content={
            "detail": "An unexpected server error occurred. Please check backend logs and try again."
        },
    )


@app.get("/api/health", tags=["Health"])
def health_check(request: Request, check_gemini: bool = False):
    db_ok = mongo_manager.ping()
    db = get_database() if db_ok else None
    user_id = get_optional_user_id(request, db) if db is not None else None
    resolved = resolve_gemini_api_key(db=db, user_id=user_id)

    gemini_configured = resolved["configured"]
    gemini_source = resolved["source"]
    has_custom_gemini_key = resolved["has_custom_key"]
    gemini_connected = None
    gemini_error = None
    gemini_model = (settings.gemini_model or "").strip() or None

    if check_gemini:
        gemini_status = check_gemini_connection(db=db, user_id=user_id)
        gemini_configured = gemini_status["gemini_configured"]
        gemini_connected = gemini_status["gemini_connected"]
        gemini_model = gemini_status["gemini_model"]
        gemini_source = gemini_status["gemini_source"]
        has_custom_gemini_key = gemini_status["has_custom_gemini_key"]
        gemini_error = gemini_status["gemini_error"]

    return {
        "status": "ok" if db_ok else "degraded",
        "backend_connected": True,
        "database_connected": db_ok,
        "gemini_configured": gemini_configured,
        "gemini_connected": gemini_connected,
        "gemini_model": gemini_model,
        "gemini_source": gemini_source,
        "has_custom_gemini_key": has_custom_gemini_key,
        "user_authenticated": user_id is not None,
        "gemini_error": gemini_error,
        "app": settings.app_name,
        "version": settings.app_version,
    }


app.include_router(auth_router)
app.include_router(profile_router)
app.include_router(lifestyle_router)
app.include_router(dashboard_router)
app.include_router(insights_router)
app.include_router(ai_router)
