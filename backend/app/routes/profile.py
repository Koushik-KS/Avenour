from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from pymongo.database import Database

from app.core.database import get_database
from app.core.security import get_current_user
from app.schemas.profile import (
    MeasurementCreateRequest,
    MeasurementPoint,
    MeasurementUpdateRequest,
    ProfileResponse,
    ProfileUpsertRequest,
)
from app.services.profile_service import (
    InvalidMeasurementIdError,
    MeasurementNotFoundError,
    create_measurement,
    delete_measurement,
    get_measurement_history,
    get_profile,
    update_measurement,
    upsert_profile,
)

router = APIRouter(prefix="/api/profile", tags=["Profile"])


@router.get("", response_model=ProfileResponse)
def read_profile(
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    return get_profile(
        db,
        user_id=current_user["id"],
        email=current_user["email"],
        full_name=current_user["full_name"],
    )


@router.put("", response_model=ProfileResponse)
@router.post("", response_model=ProfileResponse)
def save_profile(
    payload: ProfileUpsertRequest,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    return upsert_profile(
        db,
        user_id=current_user["id"],
        payload=payload,
        email=current_user["email"],
    )


@router.get("/measurements", response_model=List[MeasurementPoint])
def read_measurements(
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    return get_measurement_history(db, user_id=current_user["id"])


@router.post(
    "/measurements",
    response_model=MeasurementPoint,
    status_code=status.HTTP_201_CREATED,
)
def add_measurement(
    payload: MeasurementCreateRequest,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    return create_measurement(db, user_id=current_user["id"], payload=payload)


@router.put("/measurements/{measurement_id}", response_model=MeasurementPoint)
def edit_measurement(
    measurement_id: str,
    payload: MeasurementUpdateRequest,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    try:
        return update_measurement(
            db, user_id=current_user["id"], measurement_id=measurement_id, payload=payload
        )
    except InvalidMeasurementIdError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)
        ) from exc
    except MeasurementNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)
        ) from exc


@router.delete("/measurements/{measurement_id}")
def remove_measurement(
    measurement_id: str,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    try:
        delete_measurement(db, user_id=current_user["id"], measurement_id=measurement_id)
        return {"status": "deleted", "id": measurement_id}
    except InvalidMeasurementIdError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)
        ) from exc
    except MeasurementNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)
        ) from exc
