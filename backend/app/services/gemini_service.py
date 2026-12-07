from datetime import datetime, timezone
import json
from typing import Any, Dict, List, Optional
from bson import ObjectId
from bson.errors import InvalidId
from google import genai
from google.genai import types
from pydantic import BaseModel
from pymongo.database import Database

from app.core.config import settings
from app.core.security import decrypt_secret, encrypt_secret
from app.schemas.lifestyle import FoodImageAnalysisResponse, ScannedFoodItem


class _GeminiFoodItemSchema(BaseModel):
    food_name: str
    estimated_serving_quantity: str
    estimated_calories: Optional[float]
    estimated_protein_g: Optional[float]
    estimated_carbs_g: Optional[float]
    estimated_fat_g: Optional[float]


class _GeminiFoodAnalysisSchema(BaseModel):
    is_food_detected: bool
    summary_food_name: str
    estimated_serving_quantity: str
    estimated_calories: Optional[float]
    estimated_protein_g: Optional[float]
    estimated_carbs_g: Optional[float]
    estimated_fat_g: Optional[float]
    items: List[_GeminiFoodItemSchema]
    estimation_notes: str


EDUCATIONAL_DISCLAIMER = (
    "Educational AI Insight: AVENOUR provides general wellness and physiological "
    "education based on your self-reported lifestyle logs. It does not measure internal "
    "organs, diagnose medical conditions, or replace professional healthcare advice."
)


class GeminiUnavailableError(Exception):
    """Raised when Gemini cannot be reached or is not configured."""


def _is_env_gemini_configured() -> bool:
    api_key = (settings.gemini_api_key or "").strip()
    return bool(api_key and api_key != "your_gemini_api_key")


def is_gemini_configured(
    db: Optional[Database] = None, user_id: Optional[str] = None
) -> bool:
    return resolve_gemini_api_key(db=db, user_id=user_id)["configured"]


def resolve_gemini_api_key(
    db: Optional[Database] = None,
    user_id: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Resolve active Gemini API key using priority:
    1. Authenticated user's custom Gemini API key (decrypted from MongoDB).
    2. Backend GEMINI_API_KEY environment configuration.
    """
    if db is not None and user_id:
        try:
            oid = ObjectId(user_id)
            doc = db["users"].find_one(
                {"_id": oid}, {"custom_gemini_api_key_enc": 1}
            )
            if doc and doc.get("custom_gemini_api_key_enc"):
                custom_key = decrypt_secret(doc["custom_gemini_api_key_enc"])
                if custom_key and custom_key.strip():
                    return {
                        "api_key": custom_key.strip(),
                        "source": "Custom API Key",
                        "has_custom_key": True,
                        "configured": True,
                    }
        except InvalidId:
            pass

    if _is_env_gemini_configured():
        return {
            "api_key": settings.gemini_api_key.strip(),
            "source": "Backend Environment API Key",
            "has_custom_key": False,
            "configured": True,
        }

    return {
        "api_key": None,
        "source": "Not Configured",
        "has_custom_key": False,
        "configured": False,
    }


def _sanitize_gemini_error(exc: Exception, active_model: Optional[str]) -> str:
    msg = str(exc).lower()
    if (
        "401" in msg
        or "403" in msg
        or "unauthenticated" in msg
        or "api key not valid" in msg
        or "permission_denied" in msg
        or "access_token_type_unsupported" in msg
    ):
        return "Gemini API authentication failed. Please verify your Gemini API key."
    if "404" in msg or "not found" in msg:
        return f"Configured Gemini model '{active_model}' was not found."
    if "429" in msg or "quota" in msg or "resource_exhausted" in msg:
        return "Gemini API quota or rate limit exceeded. Please try again later."
    return "Unable to reach the Gemini API service right now."


def validate_gemini_api_key(api_key: str) -> Dict[str, Any]:
    """Validate a candidate Gemini API key with a real Gemini API call."""
    cleaned = (api_key or "").strip()
    active_model = (settings.gemini_model or "").strip() or None
    if not cleaned or cleaned == "your_gemini_api_key":
        return {
            "valid": False,
            "gemini_model": active_model,
            "error": "Please enter a valid Gemini API key.",
        }
    if not active_model:
        return {
            "valid": False,
            "gemini_model": None,
            "error": "GEMINI_MODEL is not configured in backend/.env.",
        }

    try:
        client = genai.Client(api_key=cleaned)
        client.models.get(model=active_model)
        client.models.generate_content(
            model=active_model,
            contents="ok",
            config=types.GenerateContentConfig(max_output_tokens=1),
        )
        return {
            "valid": True,
            "gemini_model": active_model,
            "error": None,
        }
    except Exception as exc:
        return {
            "valid": False,
            "gemini_model": active_model,
            "error": _sanitize_gemini_error(exc, active_model),
        }


def check_gemini_connection(
    db: Optional[Database] = None,
    user_id: Optional[str] = None,
    override_api_key: Optional[str] = None,
) -> Dict[str, Any]:
    """Safely verify live Gemini connectivity and active model without exposing secrets."""
    active_model = (settings.gemini_model or "").strip() or None

    if override_api_key is not None and override_api_key.strip():
        resolved = resolve_gemini_api_key(db=db, user_id=user_id)
        validation = validate_gemini_api_key(override_api_key)
        return {
            "gemini_configured": True,
            "gemini_connected": validation["valid"],
            "gemini_model": validation["gemini_model"],
            "gemini_source": "Candidate Custom API Key",
            "has_custom_gemini_key": resolved["has_custom_key"],
            "gemini_error": validation["error"],
        }

    resolved = resolve_gemini_api_key(db=db, user_id=user_id)
    if not resolved["configured"]:
        return {
            "gemini_configured": False,
            "gemini_connected": False,
            "gemini_model": active_model,
            "gemini_source": resolved["source"],
            "has_custom_gemini_key": resolved["has_custom_key"],
            "gemini_error": "No Gemini API key is configured. Add a custom key or set GEMINI_API_KEY in backend/.env.",
        }

    validation = validate_gemini_api_key(resolved["api_key"])
    return {
        "gemini_configured": True,
        "gemini_connected": validation["valid"],
        "gemini_model": validation["gemini_model"],
        "gemini_source": resolved["source"],
        "has_custom_gemini_key": resolved["has_custom_key"],
        "gemini_error": validation["error"],
    }


def save_user_custom_gemini_key(
    db: Database, user_id: str, api_key: str
) -> Dict[str, Any]:
    """Validate via live Gemini request, encrypt, and persist custom API key in MongoDB."""
    cleaned = (api_key or "").strip()
    validation = validate_gemini_api_key(cleaned)
    if not validation["valid"]:
        raise GeminiUnavailableError(validation["error"])

    encrypted = encrypt_secret(cleaned)
    db["users"].update_one(
        {"_id": ObjectId(user_id)},
        {
            "$set": {
                "custom_gemini_api_key_enc": encrypted,
                "custom_gemini_updated_at": datetime.now(timezone.utc),
            }
        },
    )

    return {
        "gemini_configured": True,
        "gemini_connected": True,
        "gemini_model": validation["gemini_model"],
        "gemini_source": "Custom API Key",
        "has_custom_gemini_key": True,
        "gemini_error": None,
        "message": "Custom Gemini API key verified and saved securely.",
    }


def clear_user_custom_gemini_key(db: Database, user_id: str) -> Dict[str, Any]:
    """Remove the user's custom Gemini API key and re-evaluate status via env fallback."""
    db["users"].update_one(
        {"_id": ObjectId(user_id)},
        {
            "$unset": {
                "custom_gemini_api_key_enc": "",
                "custom_gemini_updated_at": "",
            }
        },
    )
    status_info = check_gemini_connection(db=db, user_id=user_id)
    status_info["message"] = "Custom Gemini API key removed."
    return status_info


def _get_client(
    db: Optional[Database] = None, user_id: Optional[str] = None
) -> genai.Client:
    resolved = resolve_gemini_api_key(db=db, user_id=user_id)
    if not resolved["configured"] or not resolved["api_key"]:
        raise GeminiUnavailableError(
            "Gemini API key is not configured. Save a custom Gemini API key in System Connection Status or set GEMINI_API_KEY in backend/.env."
        )
    return genai.Client(api_key=resolved["api_key"])


def generate_body_impact_explanation(
    profile_summary: Dict[str, Any],
    metrics_summary: Dict[str, Any],
    records_count: int,
    date_range_label: str,
    db: Optional[Database] = None,
    user_id: Optional[str] = None,
) -> str:
    """Use Google GenAI SDK to produce grounded educational body impact insights."""
    client = _get_client(db=db, user_id=user_id)

    system_instruction = (
        "You are AVENOUR's physiological education assistant. "
        "Analyze ONLY the actual user profile and aggregated lifestyle data provided. "
        "Do NOT invent missing measurements, do NOT fabricate numbers, and do NOT diagnose diseases. "
        "Clearly distinguish correlation in self-reported habits from causation, and separate "
        "general physiological relationships from personalized observations. Use concise markdown headings: "
        "1) Personalized Pattern Summary, 2) Body Systems Connection, 3) Practical Evidence-Aware Next Steps. "
        "Never use emojis."
    )

    prompt_payload = {
        "date_range": date_range_label,
        "records_analyzed": records_count,
        "profile_context": profile_summary,
        "aggregated_lifestyle_metrics": metrics_summary,
    }

    try:
        response = client.models.generate_content(
            model=settings.gemini_model,
            contents=(
                "Provide an educational body impact analysis grounded strictly in this JSON data. "
                "Any field with null means the user did not log that metric; mention it as unavailable "
                "rather than assuming zero.\n\n"
                + json.dumps(prompt_payload, default=str)
            ),
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
                temperature=0.4,
            ),
        )
        text = (response.text or "").strip()
        if not text:
            raise GeminiUnavailableError("Gemini returned an empty response.")
        return text
    except GeminiUnavailableError:
        raise
    except Exception as exc:
        raise GeminiUnavailableError(
            f"Unable to generate Gemini AI insights right now: {_sanitize_gemini_error(exc, settings.gemini_model)}"
        ) from exc


def generate_dashboard_insight(
    profile_summary: Dict[str, Any],
    metrics_summary: Dict[str, Any],
    db: Optional[Database] = None,
    user_id: Optional[str] = None,
) -> str:
    """Generate a concise 2-3 sentence educational insight for the Dashboard."""
    client = _get_client(db=db, user_id=user_id)

    system_instruction = (
        "You are AVENOUR's lifestyle intelligence assistant. Write a concise 2-3 sentence "
        "educational observation based strictly on the provided user metrics. Do not invent data "
        "or diagnose medical conditions. Never use emojis."
    )

    try:
        response = client.models.generate_content(
            model=settings.gemini_model,
            contents=json.dumps(
                {"profile": profile_summary, "metrics": metrics_summary},
                default=str,
            ),
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
                temperature=0.3,
            ),
        )
        text = (response.text or "").strip()
        if not text:
            raise GeminiUnavailableError("Gemini returned an empty dashboard insight.")
        return text
    except GeminiUnavailableError:
        raise
    except Exception as exc:
        raise GeminiUnavailableError(
            _sanitize_gemini_error(exc, settings.gemini_model)
        ) from exc


def generate_ai_chat_reply(
    user_message: str,
    page_context: str,
    page_path: str,
    profile_context: Optional[Dict[str, Any]],
    recent_lifestyle_summary: Dict[str, Any],
    measurement_context: Optional[List[Dict[str, Any]]],
    history: List[Dict[str, str]],
    db: Optional[Database] = None,
    user_id: Optional[str] = None,
) -> str:
    """Generate a contextual educational chat response using Google GenAI SDK."""
    client = _get_client(db=db, user_id=user_id)

    system_instruction = (
        "You are AVENOUR Assistant, an educational Human Digital Twin and lifestyle physiology guide. "
        "Rules: "
        "1) Ground answers strictly in the authenticated user's provided profile, measurements, and lifestyle records. "
        "2) Never fabricate missing records, body fat %, muscle mass, organ measurements, or diagnoses. "
        "3) Explicitly state when specific metrics are missing or not logged. "
        "4) Clearly distinguish general physiological facts from personal observations. "
        "5) Tailor your explanation to the user's current page context when helpful. "
        "6) Never use emojis."
    )

    context_block = {
        "current_page": page_context,
        "current_route": page_path,
        "profile": profile_context,
        "recent_lifestyle_summary": recent_lifestyle_summary,
        "recent_measurements": measurement_context,
    }

    conversation_lines = []
    for item in history[-12:]:
        role_label = "User" if item["role"] == "user" else "Assistant"
        conversation_lines.append(f"{role_label}: {item['content']}")

    prompt = (
        "Authenticated User Context (actual saved data only):\n"
        f"{json.dumps(context_block, default=str)}\n\n"
        + (
            "Conversation History:\n" + "\n".join(conversation_lines) + "\n\n"
            if conversation_lines
            else ""
        )
        + f"Current User Question: {user_message}"
    )

    try:
        response = client.models.generate_content(
            model=settings.gemini_model,
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
                temperature=0.5,
            ),
        )
        text = (response.text or "").strip()
        if not text:
            raise GeminiUnavailableError("Gemini returned an empty reply.")
        return text
    except GeminiUnavailableError:
        raise
    except Exception as exc:
        raise GeminiUnavailableError(
            _sanitize_gemini_error(exc, settings.gemini_model)
        ) from exc


def analyze_food_image_nutrition(
    image_bytes: bytes,
    mime_type: str,
    db: Optional[Database] = None,
    user_id: Optional[str] = None,
) -> FoodImageAnalysisResponse:
    """Analyze a food image via Gemini Vision and return structured AI-estimated nutrition."""
    client = _get_client(db=db, user_id=user_id)

    system_instruction = (
        "You are AVENOUR's nutritional image estimation assistant. "
        "Inspect the provided image carefully. "
        "1) If there is no recognizable food or beverage, set is_food_detected=false, "
        "leave numeric nutrition estimates null, and explain why in estimation_notes. "
        "2) If food is visible, identify each distinct food item separately in items[] "
        "and provide a combined meal summary in summary_food_name and estimated_serving_quantity. "
        "3) Provide visual rough estimates only for calories (kcal), protein (g), carbs (g), and fat (g). "
        "4) Never claim exact gram weights or laboratory accuracy; explain visual estimation limitations "
        "(such as hidden cooking oils, sauces, or density) in estimation_notes. "
        "5) Never use emojis."
    )

    try:
        response = client.models.generate_content(
            model=settings.gemini_model,
            contents=[
                types.Part.from_bytes(data=image_bytes, mime_type=mime_type),
                "Identify the visible food item(s), estimate approximate serving quantities, "
                "and estimate calories (kcal), protein (g), carbohydrates (g), and fat (g).",
            ],
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
                response_mime_type="application/json",
                response_schema=_GeminiFoodAnalysisSchema,
                temperature=0.2,
            ),
        )
        raw_text = (response.text or "").strip()
        if not raw_text:
            raise GeminiUnavailableError("Gemini returned an empty food analysis response.")

        raw_parsed = _GeminiFoodAnalysisSchema.model_validate_json(raw_text)
        return FoodImageAnalysisResponse(
            is_food_detected=raw_parsed.is_food_detected,
            summary_food_name=raw_parsed.summary_food_name,
            estimated_serving_quantity=raw_parsed.estimated_serving_quantity,
            estimated_calories=raw_parsed.estimated_calories,
            estimated_protein_g=raw_parsed.estimated_protein_g,
            estimated_carbs_g=raw_parsed.estimated_carbs_g,
            estimated_fat_g=raw_parsed.estimated_fat_g,
            items=[
                ScannedFoodItem(
                    food_name=item.food_name,
                    estimated_serving_quantity=item.estimated_serving_quantity,
                    estimated_calories=item.estimated_calories,
                    estimated_protein_g=item.estimated_protein_g,
                    estimated_carbs_g=item.estimated_carbs_g,
                    estimated_fat_g=item.estimated_fat_g,
                )
                for item in raw_parsed.items
            ],
            estimation_notes=raw_parsed.estimation_notes,
            ai_estimated=True,
        )
    except GeminiUnavailableError:
        raise
    except Exception as exc:
        raise GeminiUnavailableError(
            _sanitize_gemini_error(exc, settings.gemini_model)
        ) from exc
