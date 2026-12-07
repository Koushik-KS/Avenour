from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class BodyImpactRequest(BaseModel):
    user_id: str = Field(default="default-user", min_length=1, max_length=64)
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
    has_sufficient_data: bool
    summary_metrics: Dict[str, Any]
    system_impacts: List[SystemImpactCard]
    positive_habits: List[str]
    areas_for_improvement: List[str]
    practical_suggestions: List[str]
    ai_insights: Optional[str] = None
    ai_generated: bool = False
    ai_error: Optional[str] = None
    disclaimer: str


class ChatMessageItem(BaseModel):
    role: str = Field(..., pattern="^(user|assistant)$")
    content: str = Field(..., min_length=1, max_length=4000)


class AIChatRequest(BaseModel):
    user_id: str = Field(default="default-user", min_length=1, max_length=64)
    message: str = Field(..., min_length=1, max_length=2000)
    page_context: str = Field(default="Dashboard", max_length=120)
    page_path: str = Field(default="/", max_length=120)
    history: List[ChatMessageItem] = Field(default_factory=list)


class AIChatResponse(BaseModel):
    reply: str
    ai_generated: bool = True
    context_used: Dict[str, Any]
    disclaimer: str
