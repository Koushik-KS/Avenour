from typing import Optional
from fastapi import APIRouter, Depends, Query
from pymongo.database import Database

from app.core.database import get_database
from app.services.analytics_service import get_dashboard_summary

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("")
def read_dashboard(
    user_id: str = Query(default="default-user"),
    selected_date: Optional[str] = Query(default=None),
    days: int = Query(default=7, ge=1, le=90),
    db: Database = Depends(get_database),
):
    return get_dashboard_summary(
        db,
        user_id=user_id,
        selected_date=selected_date,
        days=days,
    )
