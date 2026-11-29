from fastapi import APIRouter, Depends

from app.api.security import require_internal_token
from app.chat.minimal import answer
from app.chat.schemas import ChatRequest, ChatResponse

router = APIRouter(
    prefix="/internal/v1/chat",
    tags=["chat"],
    dependencies=[Depends(require_internal_token)],
)


@router.post("", response_model=ChatResponse)
def chat(payload: ChatRequest) -> ChatResponse:
    # Pertanyaan tidak dicatat ke log: bisa memuat data pribadi
    text = answer(payload.question, payload.context.issue_codes, payload.context.dimensions)
    return ChatResponse(answer=text)