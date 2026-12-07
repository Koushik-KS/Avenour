from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from pymongo.database import Database

from app.core.database import get_database
from app.core.security import get_current_user
from app.schemas.analysis import (
    AIChatRequest,
    AIChatResponse,
    ConversationCreateRequest,
    ConversationDetailResponse,
    ConversationMessageRequest,
    ConversationSummaryResponse,
    CustomGeminiConfigRequest,
    CustomGeminiTestRequest,
    GeminiConfigStatusResponse,
)
from app.services.ai_conversation_service import (
    ConversationNotFoundError,
    InvalidConversationIdError,
    create_conversation,
    delete_conversation,
    get_conversation,
    list_conversations,
    send_message_to_conversation,
)
from app.services.gemini_service import (
    EDUCATIONAL_DISCLAIMER,
    GeminiUnavailableError,
    check_gemini_connection,
    clear_user_custom_gemini_key,
    save_user_custom_gemini_key,
)

router = APIRouter(prefix="/api/ai", tags=["AI Assistant"])


@router.put("/config/gemini", response_model=GeminiConfigStatusResponse)
def save_custom_gemini_config(
    payload: CustomGeminiConfigRequest,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    try:
        return save_user_custom_gemini_key(
            db=db, user_id=current_user["id"], api_key=payload.api_key
        )
    except GeminiUnavailableError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)
        ) from exc


@router.post("/config/gemini/test", response_model=GeminiConfigStatusResponse)
def test_custom_gemini_config(
    payload: CustomGeminiTestRequest,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    return check_gemini_connection(
        db=db,
        user_id=current_user["id"],
        override_api_key=payload.api_key,
    )


@router.delete("/config/gemini", response_model=GeminiConfigStatusResponse)
def clear_custom_gemini_config(
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    return clear_user_custom_gemini_key(db=db, user_id=current_user["id"])


@router.get("/conversations", response_model=List[ConversationSummaryResponse])
def get_user_conversations(
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    return list_conversations(db, user_id=current_user["id"])


@router.post(
    "/conversations",
    response_model=ConversationDetailResponse,
    status_code=status.HTTP_201_CREATED,
)
def start_conversation(
    payload: ConversationCreateRequest,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    return create_conversation(
        db,
        user_id=current_user["id"],
        title=payload.title,
        page_context=payload.page_context,
    )


@router.get(
    "/conversations/{conversation_id}",
    response_model=ConversationDetailResponse,
)
def read_conversation(
    conversation_id: str,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    try:
        return get_conversation(
            db, user_id=current_user["id"], conversation_id=conversation_id
        )
    except InvalidConversationIdError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)
        ) from exc
    except ConversationNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)
        ) from exc


@router.post(
    "/conversations/{conversation_id}/messages",
    response_model=AIChatResponse,
)
def post_conversation_message(
    conversation_id: str,
    payload: ConversationMessageRequest,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    try:
        updated, reply, context_used = send_message_to_conversation(
            db=db,
            user_id=current_user["id"],
            conversation_id=conversation_id,
            user_message=payload.message,
            page_context=payload.page_context,
            page_path=payload.page_path,
            email=current_user["email"],
        )
        return AIChatResponse(
            reply=reply,
            conversation_id=updated["id"],
            ai_generated=True,
            context_used=context_used,
            disclaimer=EDUCATIONAL_DISCLAIMER,
        )
    except InvalidConversationIdError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)
        ) from exc
    except ConversationNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)
        ) from exc
    except GeminiUnavailableError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)
        ) from exc


@router.delete("/conversations/{conversation_id}")
def remove_conversation(
    conversation_id: str,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    try:
        delete_conversation(
            db, user_id=current_user["id"], conversation_id=conversation_id
        )
        return {"status": "deleted", "id": conversation_id}
    except InvalidConversationIdError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)
        ) from exc
    except ConversationNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)
        ) from exc


@router.post("/chat", response_model=AIChatResponse)
def ai_chat(
    payload: AIChatRequest,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    """Persist chat inside a conversation (creating one automatically if omitted)."""
    conv_id = payload.conversation_id
    try:
        if conv_id:
            get_conversation(db, user_id=current_user["id"], conversation_id=conv_id)
        else:
            created = create_conversation(
                db,
                user_id=current_user["id"],
                page_context=payload.page_context,
            )
            conv_id = created["id"]

        updated, reply, context_used = send_message_to_conversation(
            db=db,
            user_id=current_user["id"],
            conversation_id=conv_id,
            user_message=payload.message,
            page_context=payload.page_context,
            page_path=payload.page_path,
            email=current_user["email"],
        )
    except InvalidConversationIdError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)
        ) from exc
    except ConversationNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)
        ) from exc
    except GeminiUnavailableError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)
        ) from exc

    return AIChatResponse(
        reply=reply,
        conversation_id=updated["id"],
        ai_generated=True,
        context_used=context_used,
        disclaimer=EDUCATIONAL_DISCLAIMER,
    )
