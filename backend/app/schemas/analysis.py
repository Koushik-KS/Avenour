from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class BodyImpactRequest(BaseModel):
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    include_ai: bool = True


class SystemImpactCard(BaseModel):
    system_id: str
    system_name: str
    observed_factors: List[str]
    general_physiological_link: str
    personalized_observation: str
    data_status: str


class BodyImpactResponse(BaseModel):
    user_id: str
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    records_analyzed: int
    days_analyzed: int
    has_sufficient_data: bool
    summary_metrics: Dict[str, Any]
    system_impacts: List[SystemImpactCard]
    positive_habits: List[str]
    areas_for_improvement: List[str]
    practical_suggestions: List[str]
    limitations_and_missing_data: List[str]
    ai_insights: Optional[str] = None
    ai_generated: bool = False
    ai_error: Optional[str] = None
    disclaimer: str


class ChatMessageItem(BaseModel):
    role: str = Field(..., pattern="^(user|assistant)$")
    content: str = Field(..., min_length=1, max_length=4000)
    created_at: Optional[datetime] = None


class AIChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    page_context: str = Field(default="Dashboard", max_length=120)
    page_path: str = Field(default="/", max_length=120)
    conversation_id: Optional[str] = None
    history: List[ChatMessageItem] = Field(default_factory=list)


class AIChatResponse(BaseModel):
    reply: str
    conversation_id: Optional[str] = None
    ai_generated: bool = True
    context_used: Dict[str, Any]
    disclaimer: str


class ConversationCreateRequest(BaseModel):
    title: Optional[str] = Field(default=None, max_length=120)
    page_context: str = Field(default="AI Assistant", max_length=120)


class ConversationMessageRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    page_context: str = Field(default="AI Assistant", max_length=120)
    page_path: str = Field(default="/ai-assistant", max_length=120)


class ConversationSummaryResponse(BaseModel):
    id: str
    user_id: str
    title: str
    page_context: str
    message_count: int
    last_message_preview: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ConversationDetailResponse(BaseModel):
    id: str
    user_id: str
    title: str
    page_context: str
    messages: List[ChatMessageItem]
    created_at: datetime
    updated_at: datetime


class CustomGeminiConfigRequest(BaseModel):
    api_key: str = Field(..., min_length=10, max_length=512)


class CustomGeminiTestRequest(BaseModel):
    api_key: Optional[str] = Field(default=None, max_length=512)


class GeminiConfigStatusResponse(BaseModel):
    gemini_configured: bool
    gemini_connected: bool
    gemini_model: Optional[str] = None
    gemini_source: str
    has_custom_gemini_key: bool
    gemini_error: Optional[str] = None
    message: Optional[str] = None
