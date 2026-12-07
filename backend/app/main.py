from contextlib import asynccontextmanager
import logging
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pymongo.errors import PyMongoError

from app.core.config import settings
from app.core.database import mongo_manager
from app.routes.ai import router as ai_router
from app.routes.auth import router as auth_router
from app.routes.dashboard import router as dashboard_router
from app.routes.insights import router as insights_router
from app.routes.lifestyle import router as lifestyle_router
from app.routes.profile import router as profile_router
from app.services.gemini_service import is_gemini_configured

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


@app.get("/api/health", tags=["Health"])
def health_check():
    db_ok = mongo_manager.ping()
    return {
        "status": "ok" if db_ok else "degraded",
        "database_connected": db_ok,
        "gemini_configured": is_gemini_configured(),
        "app": settings.app_name,
        "version": settings.app_version,
    }


app.include_router(auth_router)
app.include_router(profile_router)
app.include_router(lifestyle_router)
app.include_router(dashboard_router)
app.include_router(insights_router)
app.include_router(ai_router)
