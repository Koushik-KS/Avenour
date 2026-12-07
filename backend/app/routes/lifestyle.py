from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pymongo.database import Database

from app.core.database import get_database
from app.core.security import get_current_user
from app.schemas.lifestyle import (
    LifestyleRecordCreate,
    LifestyleRecordResponse,
    LifestyleRecordUpdate,
)
from app.services.lifestyle_service import (
    InvalidRecordIdError,
    RecordNotFoundError,
    create_lifestyle_record,
    delete_lifestyle_record,
    get_lifestyle_record,
    list_lifestyle_records,
    update_lifestyle_record,
)

router = APIRouter(prefix="/api/lifestyle", tags=["Lifestyle"])


@router.get("", response_model=List[LifestyleRecordResponse])
def get_lifestyle_records(
    category: Optional[str] = Query(default=None),
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
    limit: int = Query(default=200, ge=1, le=500),
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    return list_lifestyle_records(
        db,
        user_id=current_user["id"],
        category=category,
        start_date=start_date,
        end_date=end_date,
        limit=limit,
    )


@router.post(
    "",
    response_model=LifestyleRecordResponse,
    status_code=status.HTTP_201_CREATED,
)
def add_lifestyle_record(
    payload: LifestyleRecordCreate,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    return create_lifestyle_record(db, user_id=current_user["id"], payload=payload)


@router.get("/{record_id}", response_model=LifestyleRecordResponse)
def read_single_lifestyle_record(
    record_id: str,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    try:
        return get_lifestyle_record(db, user_id=current_user["id"], record_id=record_id)
    except InvalidRecordIdError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)
        ) from exc
    except RecordNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)
        ) from exc


@router.put("/{record_id}", response_model=LifestyleRecordResponse)
def edit_lifestyle_record(
    record_id: str,
    payload: LifestyleRecordUpdate,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    try:
        return update_lifestyle_record(
            db, user_id=current_user["id"], record_id=record_id, payload=payload
        )
    except InvalidRecordIdError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)
        ) from exc
    except RecordNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)
        ) from exc
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)
        ) from exc


@router.delete("/{record_id}", status_code=status.HTTP_200_OK)
def remove_lifestyle_record(
    record_id: str,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    try:
        delete_lifestyle_record(db, user_id=current_user["id"], record_id=record_id)
        return {"status": "deleted", "id": record_id}
    except InvalidRecordIdError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)
        ) from exc
    except RecordNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)
        ) from exc
