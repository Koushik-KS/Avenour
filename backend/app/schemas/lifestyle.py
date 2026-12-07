from datetime import datetime
import re
from typing import List, Literal, Optional
from pydantic import BaseModel, Field, field_validator


DATE_PATTERN = re.compile(r"^\d{4}-\d{2}-\d{2}$")


class NutritionEntry(BaseModel):
    meal_type: Literal["breakfast", "lunch", "dinner", "snack"]
    food_name: str = Field(..., min_length=1, max_length=120)
    quantity: str = Field(..., min_length=1, max_length=80)
    calories: Optional[float] = Field(default=None, ge=0, le=10000)
    protein_g: Optional[float] = Field(default=None, ge=0, le=1000)
    carbs_g: Optional[float] = Field(default=None, ge=0, le=1500)
    fat_g: Optional[float] = Field(default=None, ge=0, le=1000)

    @field_validator("food_name", "quantity")
    @classmethod
    def strip_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be empty")
        return cleaned


class PhysicalActivityEntry(BaseModel):
    activity_type: str = Field(..., min_length=1, max_length=100)
    duration_minutes: int = Field(..., gt=0, le=1440)
    intensity: Literal["low", "moderate", "vigorous"]

    @field_validator("activity_type")
    @classmethod
    def strip_activity(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Activity type cannot be empty")
        return cleaned


class MovementMetrics(BaseModel):
    steps: Optional[int] = Field(default=None, ge=0, le=200000)
    active_minutes: Optional[int] = Field(default=None, ge=0, le=1440)


class SittingMetrics(BaseModel):
    sitting_duration_minutes: Optional[int] = Field(default=None, ge=0, le=1440)


class SleepMetrics(BaseModel):
    sleep_duration_hours: Optional[float] = Field(default=None, gt=0, le=24)
    sleep_quality: Optional[Literal["poor", "fair", "good", "excellent"]] = None


class MentalWellnessMetrics(BaseModel):
    focus_level: Optional[int] = Field(default=None, ge=1, le=10)
    stress_level: Optional[int] = Field(default=None, ge=1, le=10)
    mood: Optional[str] = Field(default=None, max_length=60)


class AdditionalInfo(BaseModel):
    water_intake_ml: Optional[int] = Field(default=None, ge=0, le=20000)
    daily_notes: Optional[str] = Field(default=None, max_length=2000)


class LifestyleRecordCreate(BaseModel):
    user_id: str = Field(default="default-user", min_length=1, max_length=64)
    date: str = Field(..., description="YYYY-MM-DD")
    nutrition: List[NutritionEntry] = Field(default_factory=list)
    physical_activities: List[PhysicalActivityEntry] = Field(default_factory=list)
    movement: MovementMetrics = Field(default_factory=MovementMetrics)
    sitting: SittingMetrics = Field(default_factory=SittingMetrics)
    sleep: SleepMetrics = Field(default_factory=SleepMetrics)
    mental_wellness: MentalWellnessMetrics = Field(default_factory=MentalWellnessMetrics)
    additional_info: AdditionalInfo = Field(default_factory=AdditionalInfo)
    submission_token: Optional[str] = Field(default=None, max_length=128)

    @field_validator("date")
    @classmethod
    def validate_date(cls, value: str) -> str:
        if not DATE_PATTERN.match(value):
            raise ValueError("Date must be in YYYY-MM-DD format")
        datetime.strptime(value, "%Y-%m-%d")
        return value


class LifestyleRecordUpdate(BaseModel):
    date: Optional[str] = None
    nutrition: Optional[List[NutritionEntry]] = None
    physical_activities: Optional[List[PhysicalActivityEntry]] = None
    movement: Optional[MovementMetrics] = None
    sitting: Optional[SittingMetrics] = None
    sleep: Optional[SleepMetrics] = None
    mental_wellness: Optional[MentalWellnessMetrics] = None
    additional_info: Optional[AdditionalInfo] = None

    @field_validator("date")
    @classmethod
    def validate_date(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return value
        if not DATE_PATTERN.match(value):
            raise ValueError("Date must be in YYYY-MM-DD format")
        datetime.strptime(value, "%Y-%m-%d")
        return value


class LifestyleRecordResponse(BaseModel):
    id: str
    user_id: str
    date: str
    nutrition: List[NutritionEntry]
    physical_activities: List[PhysicalActivityEntry]
    movement: MovementMetrics
    sitting: SittingMetrics
    sleep: SleepMetrics
    mental_wellness: MentalWellnessMetrics
    additional_info: AdditionalInfo
    created_at: datetime
    updated_at: datetime
