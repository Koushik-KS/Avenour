import json
from typing import Any, Dict, List, Optional
from google import genai
from google.genai import types

from app.core.config import settings


EDUCATIONAL_DISCLAIMER = (
    "Educational AI Insight: AVENOUR provides general wellness and physiological "
    "education based on your self-reported lifestyle logs. It does not measure internal "
    "organs, diagnose medical conditions, or replace professional healthcare advice."
)


class GeminiUnavailableError(Exception):
    """Raised when Gemini cannot be reached or is not configured."""


def _get_client() -> genai.Client:
    api_key = (settings.gemini_api_key or "").strip()
    if not api_key:
        raise GeminiUnavailableError(
            "GEMINI_API_KEY is not configured in backend/.env. Add a valid Gemini API key to enable AI-generated insights."
        )
    return genai.Client(api_key=api_key)


def generate_body_impact_explanation(
    profile_summary: Dict[str, Any],
    metrics_summary: Dict[str, Any],
    records_count: int,
    date_range_label: str,
) -> str:
    """Use Google GenAI SDK to produce grounded educational body impact insights."""
    client = _get_client()

    system_instruction = (
        "You are AVENOUR's physiological education assistant. "
        "Analyze ONLY the actual user profile and aggregated lifestyle data provided. "
        "Do NOT invent missing measurements, do NOT fabricate numbers, and do NOT diagnose diseases. "
        "Clearly separate established general physiological relationships from personalized observations "
        "based on the user's logged habits. Use clear, concise markdown sections with headings: "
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
            f"Unable to generate Gemini AI insights right now: {str(exc)}"
        ) from exc


def generate_ai_chat_reply(
    user_message: str,
    page_context: str,
    page_path: str,
    profile_context: Optional[Dict[str, Any]],
    recent_lifestyle_summary: Dict[str, Any],
    history: List[Dict[str, str]],
) -> str:
    """Generate a contextual educational chat response using Google GenAI SDK."""
    client = _get_client()

    system_instruction = (
        "You are AVENOUR Assistant, an educational Human Digital Twin and lifestyle physiology guide. "
        "Rules: "
        "1) Keep answers concise, practical, and grounded in the provided user profile and lifestyle records. "
        "2) Never fabricate missing records, organ measurements, or diagnoses. "
        "3) Acknowledge when specific metrics were not logged by the user. "
        "4) Clearly distinguish general physiological facts from personal observations. "
        "5) Tailor your explanation to the user's current page context when helpful. "
        "6) Never use emojis."
    )

    context_block = {
        "current_page": page_context,
        "current_route": page_path,
        "profile": profile_context,
        "recent_lifestyle_summary": recent_lifestyle_summary,
    }

    conversation_lines = []
    for item in history[-10:]:
        role_label = "User" if item["role"] == "user" else "Assistant"
        conversation_lines.append(f"{role_label}: {item['content']}")

    prompt = (
        "Application Context (actual saved data only):\n"
        f"{json.dumps(context_block, default=str)}\n\n"
        + (
            "Recent Conversation:\n" + "\n".join(conversation_lines) + "\n\n"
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
            f"Gemini AI service error: {str(exc)}"
        ) from exc
