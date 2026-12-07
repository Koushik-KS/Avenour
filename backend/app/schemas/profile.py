from datetime import datetime
import re
from typing import Literal, Optional
from pydantic import BaseModel, EmailStr, Field, field_validator


DATE_PATTERN = re.compile(r"^\d{4}-\d{2}-\d{2}$")


class PersonalInfo(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    age: Optional[int] = Field(default=None, ge=1, le=120)
    gender: Optional[str] = Field(default=None, max_length=40)
    profile_picture: Optional[str] = Field(default=None, max_length=2_000_000)

    @field_validator("name")
    @classmethod
    def strip_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Name cannot be empty")
        return cleaned


class BodyBaseline(BaseModel):
    height: Optional[float] = Field(default=None, gt=0, le=300)
    current_weight: Optional[float] = Field(default=None, gt=0, le=500)
    target_weight: Optional[float] = Field(default=None, gt=0, le=500)
    personal_goal: Optional[str] = Field(default=None, max_length=250)


class LifestyleBaseline(BaseModel):
    activity_level: Optional[
        Literal["sedentary", "lightly_active", "moderately_active", "very_active", "athlete"]
    ] = None
    occupation_type: Optional[
        Literal["desk_based", "mixed", "standing", "physically_demanding", "remote_flexible"]
    ] = None
    typical_sleep_duration: Optional[float] = Field(default=None, gt=0, le=24)
    fitness_experience: Optional[
        Literal["beginner", "intermediate", "advanced"]
    ] = None


class ProfileSettings(BaseModel):
    measurement_units: Literal["metric", "imperial"] = "metric"
    share_profile_with_ai: bool = True
    share_lifestyle_with_ai: bool = True
    show_educational_disclaimers: bool = True


class ProfileUpsertRequest(BaseModel):
    personal_info: PersonalInfo
    body_baseline: BodyBaseline = Field(default_factory=BodyBaseline)
    lifestyle_baseline: LifestyleBaseline = Field(default_factory=LifestyleBaseline)
    settings: ProfileSettings = Field(default_factory=ProfileSettings)


class ProfileResponse(BaseModel):
    id: Optional[str] = None
    user_id: str
    email: Optional[EmailStr] = None
    exists: bool = True
    personal_info: PersonalInfo
    body_baseline: BodyBaseline
    lifestyle_baseline: LifestyleBaseline
    settings: ProfileSettings
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class MeasurementCreateRequest(BaseModel):
    recorded_at: str = Field(..., description="YYYY-MM-DD")
    weight: Optional[float] = Field(default=None, gt=0, le=500)
    height: Optional[float] = Field(default=None, gt=0, le=300)
    target_weight: Optional[float] = Field(default=None, gt=0, le=500)
    waist_cm: Optional[float] = Field(default=None, gt=0, le=300)
    chest_cm: Optional[float] = Field(default=None, gt=0, le=300)
    arm_cm: Optional[float] = Field(default=None, gt=0, le=150)
    thigh_cm: Optional[float] = Field(default=None, gt=0, le=200)
    notes: Optional[str] = Field(default=None, max_length=500)
    measurement_units: Literal["metric", "imperial"] = "metric"

    @field_validator("recorded_at")
    @classmethod
    def validate_date(cls, value: str) -> str:
        date_part = value[:10]
        if not DATE_PATTERN.match(date_part):
            raise ValueError("recorded_at must start with YYYY-MM-DD")
        datetime.strptime(date_part, "%Y-%m-%d")
        return date_part


class MeasurementUpdateRequest(BaseModel):
    recorded_at: Optional[str] = None
    weight: Optional[float] = Field(default=None, gt=0, le=500)
    height: Optional[float] = Field(default=None, gt=0, le=300)
    target_weight: Optional[float] = Field(default=None, gt=0, le=500)
    waist_cm: Optional[float] = Field(default=None, gt=0, le=300)
    chest_cm: Optional[float] = Field(default=None, gt=0, le=300)
    arm_cm: Optional[float] = Field(default=None, gt=0, le=150)
    thigh_cm: Optional[float] = Field(default=None, gt=0, le=200)
    notes: Optional[str] = Field(default=None, max_length=500)
    measurement_units: Optional[Literal["metric", "imperial"]] = None

    @field_validator("recorded_at")
    @classmethod
    def validate_date(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return value
        date_part = value[:10]
        if not DATE_PATTERN.match(date_part):
            raise ValueError("recorded_at must start with YYYY-MM-DD")
        datetime.strptime(date_part, "%Y-%m-%d")
        return date_part


class MeasurementPoint(BaseModel):
    id: str
    user_id: str
    recorded_at: str
    weight: Optional[float] = None
    height: Optional[float] = None
    target_weight: Optional[float] = None
    waist_cm: Optional[float] = None
    chest_cm: Optional[float] = None
    arm_cm: Optional[float] = None
    thigh_cm: Optional[float] = None
    notes: Optional[str] = None
    measurement_units: Literal["metric", "imperial"] = "metric"
