from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, Field, field_validator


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
    user_id: str = Field(default="default-user", min_length=1, max_length=64)
    personal_info: PersonalInfo
    body_baseline: BodyBaseline = Field(default_factory=BodyBaseline)
    lifestyle_baseline: LifestyleBaseline = Field(default_factory=LifestyleBaseline)
    settings: ProfileSettings = Field(default_factory=ProfileSettings)


class ProfileResponse(BaseModel):
    id: Optional[str] = None
    user_id: str
    exists: bool = True
    personal_info: PersonalInfo
    body_baseline: BodyBaseline
    lifestyle_baseline: LifestyleBaseline
    settings: ProfileSettings
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class MeasurementPoint(BaseModel):
    id: str
    user_id: str
    recorded_at: str
    weight: Optional[float] = None
    height: Optional[float] = None
    target_weight: Optional[float] = None
    measurement_units: Literal["metric", "imperial"] = "metric"
