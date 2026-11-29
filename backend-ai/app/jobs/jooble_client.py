from __future__ import annotations

import logging
from typing import Any

import httpx

import app.config as config
from app.jobs.normalizer import normalize_many
from app.jobs.schema import JobRecord

logger = logging.getLogger(__name__)

DEFAULT_INDONESIA_QUERIES: tuple[str, ...] = (
    "software engineer",
    "frontend developer",
    "backend developer",
    "data analyst",
    "ui ux designer",
    "digital marketing",
    "accounting",
    "project manager",
)


class JoobleClientError(RuntimeError):
    """Kesalahan saat memanggil Jooble Publisher API."""


def fetch_jooble_jobs(
    keywords: str,
    location: str = "Indonesia",
    page: int = 1,
    radius: str | None = None,
    salary: int | None = None,
    api_key: str | None = None,
    base_url: str | None = None,
    timeout: float = 15.0,
    client: httpx.Client | None = None,
) -> list[JobRecord]:
    """Tarik lowongan kerja dari Jooble Publisher REST API lalu normalisasi."""
    resolved_key = (api_key if api_key is not None else config.JOOBLE_API_KEY).strip()
    if not resolved_key:
        raise JoobleClientError("JOOBLE_API_KEY belum dikonfigurasi.")

    resolved_base = (base_url or config.JOOBLE_API_BASE_URL).strip().rstrip("/")
    endpoint = f"{resolved_base}/{resolved_key}"

    payload: dict[str, Any] = {
        "keywords": keywords.strip(),
        "location": location.strip(),
        "page": str(max(1, page)),
    }
    if radius:
        payload["radius"] = radius
    if salary is not None:
        payload["salary"] = salary

    own_client = client is None
    http = client or httpx.Client(timeout=timeout)
    try:
        response = http.post(endpoint, json=payload)
        response.raise_for_status()
        data = response.json()
    except httpx.HTTPStatusError as exc:
        raise JoobleClientError(
            f"Jooble API mengembalikan status HTTP {exc.response.status_code}"
        ) from exc
    except httpx.RequestError as exc:
        raise JoobleClientError(f"Gagal menghubungi Jooble API: {exc}") from exc
    except ValueError as exc:
        raise JoobleClientError("Respons JSON dari Jooble API tidak valid.") from exc
    finally:
        if own_client:
            http.close()

    if not isinstance(data, dict):
        raise JoobleClientError("Format payload Jooble API tidak terduga.")

    return normalize_many({"jobs": data.get("jobs") or []})


def fetch_indonesia_jobs(
    queries: list[str] | tuple[str, ...] | None = None,
    location: str = "Indonesia",
    max_pages: int = 1,
    api_key: str | None = None,
    base_url: str | None = None,
    timeout: float = 15.0,
    client: httpx.Client | None = None,
) -> tuple[list[JobRecord], int]:
    """Tarik beberapa kategori query lowongan Indonesia dan deduplikasi external_id."""
    active_queries = list(queries or DEFAULT_INDONESIA_QUERIES)
    deduped: list[JobRecord] = []
    seen_ids: set[str] = set()
    total_raw = 0

    own_client = client is None
    http = client or httpx.Client(timeout=timeout)
    try:
        for query in active_queries:
            for page in range(1, max(1, max_pages) + 1):
                batch = fetch_jooble_jobs(
                    keywords=query,
                    location=location,
                    page=page,
                    api_key=api_key,
                    base_url=base_url,
                    timeout=timeout,
                    client=http,
                )
                total_raw += len(batch)
                for record in batch:
                    if record.external_id in seen_ids:
                        continue
                    seen_ids.add(record.external_id)
                    deduped.append(record)
    finally:
        if own_client:
            http.close()

    logger.info(
        "Penarikan Jooble selesai: queries=%d raw=%d unique=%d",
        len(active_queries),
        total_raw,
        len(deduped),
    )
    return deduped, total_raw
