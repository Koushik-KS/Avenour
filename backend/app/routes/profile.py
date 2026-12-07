from typing import List
from fastapi import APIRouter, Depends, Query
from pymongo.database import Database

from app.core.database import get_database
from app.schemas.profile import MeasurementPoint, ProfileResponse, ProfileUpsertRequest
from app.services.profile_service import (
    get_measurement_history,
    get_profile,
    upsert_profile,
)

router = APIRouter(prefix="/api/profile", tags=["Profile"])


@router.get("", response_model=ProfileResponse)
def read_profile(
    user_id: str = Query(default="default-user"),
    db: Database = Depends(get_database),
):
    return get_profile(db, user_id=user_id)


@router.put("", response_model=ProfileResponse)
@router.post("", response_model=ProfileResponse)
def save_profile(
    payload: ProfileUpsertRequest,
    db: Database = Depends(get_database),
):
    return upsert_profile(db, payload)


@router.get("/measurements", response_model=List[MeasurementPoint])
def read_measurements(
    user_id: str = Query(default="default-user"),
    db: Database = Depends(get_database),
):
    return get_measurement_history(db, user_id=user_id)
