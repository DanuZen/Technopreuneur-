from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.api.security import require_internal_token
from app.jobs.jooble_client import DEFAULT_INDONESIA_QUERIES, JoobleClientError
from app.jobs.sync import JobSyncError, sync_jooble_once

router = APIRouter(
    prefix="/internal/v1/jobs",
    tags=["jobs"],
    dependencies=[Depends(require_internal_token)],
)


class JoobleSyncRequest(BaseModel):
    queries: list[str] = Field(
        default_factory=lambda: list(DEFAULT_INDONESIA_QUERIES),
        min_length=1,
        max_length=20,
    )
    location: str = Field(default="Indonesia", min_length=2, max_length=120)
    max_pages: int = Field(default=1, ge=1, le=5)
    push_to_backend: bool = True


@router.post("/sync")
def trigger_jooble_sync(payload: JoobleSyncRequest) -> dict:
    """Jalankan penarikan live Jooble Publisher API dan kirim ke backend-api bila siap."""
    try:
        return sync_jooble_once(
            queries=payload.queries,
            location=payload.location,
            max_pages=payload.max_pages,
            push_to_backend=payload.push_to_backend,
        )
    except JoobleClientError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except JobSyncError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
