from datetime import datetime
import re
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field, field_validator, model_validator


DATE_PATTERN = re.compile(r"^\d{4}-\d{2}-\d{2}$")

LifestyleCategory = Literal[
    "nutrition",
    "physical_activity",
    "movement",
    "sleep",
    "hydration",
    "wellness",
]

NutritionSource = Literal["manual", "ai_estimated", "ai_corrected"]


class ScannedFoodItem(BaseModel):
    food_name: str
    estimated_serving_quantity: str
    estimated_calories: Optional[float] = Field(default=None, ge=0, le=10000)
    estimated_protein_g: Optional[float] = Field(default=None, ge=0, le=1000)
    estimated_carbs_g: Optional[float] = Field(default=None, ge=0, le=1500)
    estimated_fat_g: Optional[float] = Field(default=None, ge=0, le=1000)


class FoodImageAnalysisResponse(BaseModel):
    is_food_detected: bool
    summary_food_name: str
    estimated_serving_quantity: str
    estimated_calories: Optional[float] = None
    estimated_protein_g: Optional[float] = None
    estimated_carbs_g: Optional[float] = None
    estimated_fat_g: Optional[float] = None
    items: List[ScannedFoodItem] = Field(default_factory=list)
    estimation_notes: str
    ai_estimated: bool = True


def _validate_category_values(category: str, values: Dict[str, Any]) -> Dict[str, Any]:
    if not isinstance(values, dict):
        raise ValueError("values must be an object.")

    if category == "nutrition":
        food = str(values.get("food_name") or "").strip()
        qty = str(values.get("quantity") or "").strip()
        meal_type = str(values.get("meal_type") or "meal").strip().lower()
        nutrition_source = str(values.get("nutrition_source") or "manual").strip().lower()
        if not food:
            raise ValueError("Food name is required for nutrition records.")
        if not qty:
            raise ValueError("Quantity is required for nutrition records.")
        if meal_type not in {"breakfast", "lunch", "dinner", "snack", "meal"}:
            raise ValueError("meal_type must be breakfast, lunch, dinner, snack, or meal.")
        if nutrition_source not in {"manual", "ai_estimated", "ai_corrected"}:
            raise ValueError(
                "nutrition_source must be manual, ai_estimated, or ai_corrected."
            )
        cleaned = {
            "meal_type": meal_type,
            "food_name": food,
            "quantity": qty,
            "calories": _opt_nonneg_float(values.get("calories"), "calories", 10000),
            "protein_g": _opt_nonneg_float(values.get("protein_g"), "protein_g", 1000),
            "carbs_g": _opt_nonneg_float(values.get("carbs_g"), "carbs_g", 1500),
            "fat_g": _opt_nonneg_float(values.get("fat_g"), "fat_g", 1000),
            "nutrition_source": nutrition_source,
        }
        return cleaned

    if category == "physical_activity":
        act = str(values.get("activity_type") or "").strip()
        if not act:
            raise ValueError("activity_type is required for physical activity records.")
        dur = _req_pos_int(values.get("duration_minutes"), "duration_minutes", 1440)
        intensity = str(values.get("intensity") or "moderate").strip().lower()
        if intensity not in {"low", "moderate", "vigorous"}:
            raise ValueError("intensity must be low, moderate, or vigorous.")
        return {
            "activity_type": act,
            "duration_minutes": dur,
            "intensity": intensity,
        }

    if category == "movement":
        steps = _opt_nonneg_int(values.get("steps"), "steps", 200000)
        active_minutes = _opt_nonneg_int(values.get("active_minutes"), "active_minutes", 1440)
        sitting_minutes = _opt_nonneg_int(
            values.get("sitting_duration_minutes"), "sitting_duration_minutes", 1440
        )
        if steps is None and active_minutes is None and sitting_minutes is None:
            raise ValueError(
                "Provide at least one of steps, active_minutes, or sitting_duration_minutes."
            )
        return {
            "steps": steps,
            "active_minutes": active_minutes,
            "sitting_duration_minutes": sitting_minutes,
        }

    if category == "sleep":
        hrs = _opt_pos_float(values.get("sleep_duration_hours"), "sleep_duration_hours", 24)
        quality = values.get("sleep_quality")
        if quality is not None and quality != "":
            quality = str(quality).strip().lower()
            if quality not in {"poor", "fair", "good", "excellent"}:
                raise ValueError("sleep_quality must be poor, fair, good, or excellent.")
        else:
            quality = None
        if hrs is None and quality is None:
            raise ValueError("Provide sleep_duration_hours or sleep_quality.")
        return {
            "sleep_duration_hours": hrs,
            "sleep_quality": quality,
        }

    if category == "hydration":
        water_ml = _req_pos_int(values.get("water_intake_ml"), "water_intake_ml", 20000)
        beverage = str(values.get("beverage_type") or "water").strip()
        return {
            "water_intake_ml": water_ml,
            "beverage_type": beverage or "water",
        }

    # wellness
    focus = _opt_range_int(values.get("focus_level"), "focus_level", 1, 10)
    stress = _opt_range_int(values.get("stress_level"), "stress_level", 1, 10)
    energy = _opt_range_int(values.get("energy_level"), "energy_level", 1, 10)
    mood = str(values.get("mood") or "").strip() or None
    habit = str(values.get("habit_tag") or "").strip() or None
    if focus is None and stress is None and energy is None and mood is None and habit is None:
        raise ValueError("Provide at least one wellness metric or habit tag.")
    return {
        "focus_level": focus,
        "stress_level": stress,
        "energy_level": energy,
        "mood": mood,
        "habit_tag": habit,
    }


def _opt_nonneg_float(val: Any, name: str, max_val: float) -> Optional[float]:
    if val is None or val == "":
        return None
    num = float(val)
    if num < 0 or num > max_val:
        raise ValueError(f"{name} must be between 0 and {max_val}.")
    return round(num, 2)


def _opt_pos_float(val: Any, name: str, max_val: float) -> Optional[float]:
    if val is None or val == "":
        return None
    num = float(val)
    if num <= 0 or num > max_val:
        raise ValueError(f"{name} must be greater than 0 and at most {max_val}.")
    return round(num, 2)


def _opt_nonneg_int(val: Any, name: str, max_val: int) -> Optional[int]:
    if val is None or val == "":
        return None
    num = int(val)
    if num < 0 or num > max_val:
        raise ValueError(f"{name} must be between 0 and {max_val}.")
    return num


def _req_pos_int(val: Any, name: str, max_val: int) -> int:
    if val is None or val == "":
        raise ValueError(f"{name} is required.")
    num = int(val)
    if num <= 0 or num > max_val:
        raise ValueError(f"{name} must be between 1 and {max_val}.")
    return num


def _opt_range_int(val: Any, name: str, low: int, high: int) -> Optional[int]:
    if val is None or val == "":
        return None
    num = int(val)
    if num < low or num > high:
        raise ValueError(f"{name} must be between {low} and {high}.")
    return num


class LifestyleRecordCreate(BaseModel):
    category: LifestyleCategory
    recorded_at: str = Field(..., description="ISO date-time e.g. 2026-12-07T08:30")
    values: Dict[str, Any]
    notes: Optional[str] = Field(default=None, max_length=2000)
    submission_token: Optional[str] = Field(default=None, max_length=128)

    @field_validator("recorded_at")
    @classmethod
    def validate_recorded_at(cls, value: str) -> str:
        cleaned = value.strip()
        # Accept YYYY-MM-DD or YYYY-MM-DDTHH:MM(:SS)
        if DATE_PATTERN.match(cleaned):
            datetime.strptime(cleaned, "%Y-%m-%d")
            return f"{cleaned}T12:00"
        try:
            dt = datetime.fromisoformat(cleaned.replace("Z", "+00:00"))
            return dt.strftime("%Y-%m-%dT%H:%M")
        except ValueError as exc:
            raise ValueError(
                "recorded_at must be a valid ISO date or date-time (YYYY-MM-DDTHH:MM)."
            ) from exc

    @model_validator(mode="after")
    def validate_values_for_category(self) -> "LifestyleRecordCreate":
        self.values = _validate_category_values(self.category, self.values)
        if self.notes is not None:
            self.notes = self.notes.strip() or None
        return self


class LifestyleRecordUpdate(BaseModel):
    category: Optional[LifestyleCategory] = None
    recorded_at: Optional[str] = None
    values: Optional[Dict[str, Any]] = None
    notes: Optional[str] = Field(default=None, max_length=2000)

    @field_validator("recorded_at")
    @classmethod
    def validate_recorded_at(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return value
        cleaned = value.strip()
        if DATE_PATTERN.match(cleaned):
            datetime.strptime(cleaned, "%Y-%m-%d")
            return f"{cleaned}T12:00"
        try:
            dt = datetime.fromisoformat(cleaned.replace("Z", "+00:00"))
            return dt.strftime("%Y-%m-%dT%H:%M")
        except ValueError as exc:
            raise ValueError(
                "recorded_at must be a valid ISO date or date-time (YYYY-MM-DDTHH:MM)."
            ) from exc


class LifestyleRecordResponse(BaseModel):
    id: str
    user_id: str
    category: LifestyleCategory
    date: str
    recorded_at: str
    values: Dict[str, Any]
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime
