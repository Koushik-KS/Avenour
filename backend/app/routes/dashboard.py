from typing import Optional
from fastapi import APIRouter, Depends, Query
from pymongo.database import Database

from app.core.database import get_database
from app.core.security import get_current_user
from app.services.analytics_service import get_dashboard_summary

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("")
def read_dashboard(
    selected_date: Optional[str] = Query(default=None),
    days: int = Query(default=7, ge=1, le=90),
    include_ai: bool = Query(default=False),
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    return get_dashboard_summary(
        db,
        user_id=current_user["id"],
        selected_date=selected_date,
        days=days,
        include_ai=include_ai,
        email=current_user["email"],
    )
