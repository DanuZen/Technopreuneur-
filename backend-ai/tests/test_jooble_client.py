import httpx
import pytest
from fastapi.testclient import TestClient

import app.config as config
from app.jobs.jooble_client import (
    JoobleClientError,
    fetch_indonesia_jobs,
    fetch_jooble_jobs,
)
from app.jobs.sync import push_jobs_to_backend_api, sync_jooble_once
from app.main import app


def test_fetch_jooble_jobs_requires_api_key(monkeypatch):
    monkeypatch.setattr(config, "JOOBLE_API_KEY", "")
    with pytest.raises(JoobleClientError):
        fetch_jooble_jobs("python", api_key="")


def test_fetch_jooble_jobs_parses_and_normalizes():
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.method == "POST"
        assert request.url.path == "/api/secret-jooble-key"
        return httpx.Response(
            200,
            json={
                "totalCount": 2,
                "jobs": [
                    {
                        "id": "jbl-101",
                        "title": "Backend Engineer Python",
                        "location": "Jakarta, Indonesia",
                        "snippet": "<p>Membangun REST API dengan FastAPI &amp; PostgreSQL.</p>",
                        "company": "PT Nusantara Tech",
                        "type": "Full-time",
                        "link": "https://jooble.org/desc/101",
                        "updated": "2026-11-28T08:00:00Z",
                    },
                    {
                        "id": "jbl-bad",
                        "title": "",
                        "snippet": "No title should be dropped",
                    },
                ],
            },
        )

    transport = httpx.MockTransport(handler)
    with httpx.Client(transport=transport) as client:
        jobs = fetch_jooble_jobs(
            keywords="python",
            location="Indonesia",
            api_key="secret-jooble-key",
            base_url="https://jooble.org/api",
            client=client,
        )

    assert len(jobs) == 1
    assert jobs[0].source == "jooble"
    assert jobs[0].external_id == "jbl-101"
    assert jobs[0].company == "PT Nusantara Tech"
    assert "<" not in jobs[0].description


def test_fetch_indonesia_jobs_deduplicates_external_id():
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={
                "jobs": [
                    {
                        "id": "dup-1",
                        "title": "Fullstack Developer",
                        "location": "Remote Indonesia",
                        "snippet": "React dan Node.js untuk aplikasi web.",
                        "link": "https://jooble.org/desc/dup-1",
                    },
                    {
                        "id": "uniq-2",
                        "title": "Data Analyst",
                        "location": "Bandung",
                        "snippet": "SQL dan Pandas untuk analitik bisnis.",
                        "link": "https://jooble.org/desc/uniq-2",
                    },
                ]
            },
        )

    transport = httpx.MockTransport(handler)
    with httpx.Client(transport=transport) as client:
        deduped, raw_count = fetch_indonesia_jobs(
            queries=["fullstack", "data analyst"],
            api_key="key-test",
            base_url="https://jooble.org/api",
            client=client,
        )

    assert raw_count == 4
    assert len(deduped) == 2
    assert {j.external_id for j in deduped} == {"dup-1", "uniq-2"}


def test_sync_jooble_once_pushes_to_backend_api():
    calls = []

    def handler(request: httpx.Request) -> httpx.Response:
        calls.append((request.method, str(request.url), request.headers.get("X-Internal-Token")))
        if "jooble.org" in str(request.url):
            return httpx.Response(
                200,
                json={
                    "jobs": [
                        {
                            "id": "jbl-500",
                            "title": "UI/UX Designer",
                            "location": "Yogyakarta",
                            "snippet": "Figma dan prototyping sistem desain.",
                            "company": "Studio Kreatif",
                            "link": "https://jooble.org/desc/500",
                        }
                    ]
                },
            )
        return httpx.Response(200, json={"saved": 1})

    transport = httpx.MockTransport(handler)
    with httpx.Client(transport=transport) as client:
        summary = sync_jooble_once(
            queries=["ui ux"],
            push_to_backend=True,
            api_key="jooble-test",
            base_url="https://jooble.org/api",
            backend_api_url="http://localhost:5000/api",
            internal_token="tok-internal-123",
            client=client,
        )

    assert summary["sync_status"] == "pushed"
    assert summary["deduplicated"] == 1
    assert summary["pushed"] == 1
    assert summary["backend_response"] == {"saved": 1}
    assert any("localhost:5000/api/internal/jobs/sync" in url for _, url, _ in calls)
    assert any(tok == "tok-internal-123" for _, url, tok in calls if "localhost" in url)


def test_push_jobs_requires_backend_url(monkeypatch):
    monkeypatch.setattr(config, "BACKEND_API_URL", "")
    with pytest.raises(Exception):
        push_jobs_to_backend_api([], backend_api_url="")


def test_internal_jobs_sync_endpoint_requires_token_and_works(monkeypatch):
    monkeypatch.setattr(config, "INTERNAL_TOKEN", "dev-secret-token")
    import app.api.security as security
    monkeypatch.setattr(security, "INTERNAL_TOKEN", "dev-secret-token")

    client = TestClient(app)
    unauthorized = client.post("/internal/v1/jobs/sync", json={"queries": ["python"]})
    assert unauthorized.status_code == 401

    monkeypatch.setattr(
        "app.api.jobs_routes.sync_jooble_once",
        lambda **kwargs: {
            "fetched_raw": 2,
            "deduplicated": 2,
            "pushed": 0,
            "sync_status": "dry_run",
            "jobs": [],
        },
    )
    authorized = client.post(
        "/internal/v1/jobs/sync",
        headers={"X-Internal-Token": "dev-secret-token"},
        json={"queries": ["python"], "push_to_backend": False},
    )
    assert authorized.status_code == 200
    assert authorized.json()["deduplicated"] == 2
