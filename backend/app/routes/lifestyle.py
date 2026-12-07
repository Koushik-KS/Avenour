from typing import List, Optional
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from pymongo.database import Database

from app.core.database import get_database
from app.core.security import get_current_user
from app.schemas.lifestyle import (
    FoodImageAnalysisResponse,
    LifestyleRecordCreate,
    LifestyleRecordResponse,
    LifestyleRecordUpdate,
)
from app.services.gemini_service import (
    GeminiUnavailableError,
    analyze_food_image_nutrition,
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

ALLOWED_IMAGE_TYPES = {
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/heic",
    "image/heif",
}
MAX_IMAGE_BYTES = 8 * 1024 * 1024


@router.post(
    "/nutrition/analyze-image",
    response_model=FoodImageAnalysisResponse,
    status_code=status.HTTP_200_OK,
)
async def scan_food_image(
    image: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    content_type = (image.content_type or "").lower().split(";")[0].strip()
    if content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported image format. Upload a JPEG, PNG, WEBP, or HEIC photo.",
        )

    image_bytes = await image.read()
    if not image_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded image file is empty.",
        )
    if len(image_bytes) > MAX_IMAGE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Image size exceeds the 8 MB limit.",
        )

    normalized_mime = "image/jpeg" if content_type == "image/jpg" else content_type

    try:
        analysis = analyze_food_image_nutrition(
            image_bytes,
            normalized_mime,
            db=db,
            user_id=current_user["id"],
        )
    except GeminiUnavailableError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc

    if not analysis.is_food_detected:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=analysis.estimation_notes
            or "No recognizable food items were detected in the image.",
        )

    return analysis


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
