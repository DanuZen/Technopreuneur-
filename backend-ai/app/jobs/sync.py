from __future__ import annotations

import logging
from typing import Any

import httpx

import app.config as config
from app.jobs.jooble_client import fetch_indonesia_jobs
from app.jobs.schema import JobRecord

logger = logging.getLogger(__name__)


class JobSyncError(RuntimeError):
    """Kesalahan saat mengirim lowongan tersinkronisasi ke backend-api."""


def serialize_for_backend_api(records: list[JobRecord]) -> list[dict[str, Any]]:
    """Konversi JobRecord menjadi payload siap simpan untuk backend-api."""
    return [
        {
            "source": r.source,
            "externalId": r.external_id,
            "external_id": r.external_id,
            "title": r.title,
            "companyName": r.company or "Mitra Jooble",
            "company": r.company,
            "location": r.location or "Indonesia",
            "workType": "remote" if r.remote else "full-time",
            "remote": r.remote,
            "description": r.description,
            "externalUrl": r.url,
            "url": r.url,
            "postedAt": r.posted_at,
            "posted_at": r.posted_at,
        }
        for r in records
    ]


def push_jobs_to_backend_api(
    records: list[JobRecord],
    backend_api_url: str | None = None,
    internal_token: str | None = None,
    target_path: str = "/internal/jobs/sync",
    timeout: float = 20.0,
    client: httpx.Client | None = None,
) -> dict[str, Any]:
    """Kirim batch lowongan hasil normalisasi ke backend-api dengan token internal."""
    base = (backend_api_url if backend_api_url is not None else config.BACKEND_API_URL).strip().rstrip("/")
    if not base:
        raise JobSyncError("BACKEND_API_URL belum dikonfigurasi.")

    token = (internal_token if internal_token is not None else config.INTERNAL_TOKEN).strip()
    headers: dict[str, str] = {"Content-Type": "application/json"}
    if token:
        headers["X-Internal-Token"] = token

    url = f"{base}/{target_path.lstrip('/')}"
    body = {"jobs": serialize_for_backend_api(records)}

    own_client = client is None
    http = client or httpx.Client(timeout=timeout)
    try:
        resp = http.post(url, json=body, headers=headers)
        resp.raise_for_status()
        data = resp.json() if resp.content else {}
    except httpx.HTTPStatusError as exc:
        raise JobSyncError(
            f"Backend API menolak sync dengan HTTP {exc.response.status_code}"
        ) from exc
    except httpx.RequestError as exc:
        raise JobSyncError(f"Gagal mengirim batch ke Backend API: {exc}") from exc
    except ValueError:
        data = {}
    finally:
        if own_client:
            http.close()

    return {
        "pushed": len(records),
        "endpoint": url,
        "backend_response": data if isinstance(data, dict) else {},
    }


def sync_jooble_once(
    queries: list[str] | tuple[str, ...] | None = None,
    location: str = "Indonesia",
    max_pages: int = 1,
    push_to_backend: bool = True,
    api_key: str | None = None,
    base_url: str | None = None,
    backend_api_url: str | None = None,
    internal_token: str | None = None,
    client: httpx.Client | None = None,
) -> dict[str, Any]:
    """Tarik lowongan live Jooble dan kirim ke backend-api bila aktif."""
    records, raw_count = fetch_indonesia_jobs(
        queries=queries,
        location=location,
        max_pages=max_pages,
        api_key=api_key,
        base_url=base_url,
        client=client,
    )

    result: dict[str, Any] = {
        "fetched_raw": raw_count,
        "deduplicated": len(records),
        "pushed": 0,
        "jobs": [r.model_dump() for r in records],
    }

    resolved_backend = (
        backend_api_url if backend_api_url is not None else config.BACKEND_API_URL
    ).strip()
    if not push_to_backend:
        result["sync_status"] = "dry_run"
        return result

    if not resolved_backend:
        result["sync_status"] = "skipped_no_backend_url"
        return result

    push_summary = push_jobs_to_backend_api(
        records,
        backend_api_url=resolved_backend,
        internal_token=internal_token,
        client=client,
    )
    result["pushed"] = push_summary["pushed"]
    result["sync_status"] = "pushed"
    result["backend_response"] = push_summary["backend_response"]
    return result
