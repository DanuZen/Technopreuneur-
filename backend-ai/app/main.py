import os

import sentry_sdk
from app.config import RULES_VERSION

_sentry_dsn = os.getenv("SENTRY_DSN")
if _sentry_dsn:
    _sentry_environment = os.getenv("SENTRY_ENVIRONMENT", "development")

    def _sanitize_sentry_event(event, hint):
        request = event.get("request")
        if isinstance(request, dict):
            for key in ("data", "query_string", "cookies", "headers"):
                request.pop(key, None)
            url = request.get("url")
            if isinstance(url, str):
                request["url"] = url.split("?", 1)[0]
        return event

    sentry_sdk.init(
        dsn=_sentry_dsn,
        environment=_sentry_environment,
        traces_sample_rate=1.0 if _sentry_environment == "development" else 0.1,
        send_default_pii=False,
        include_local_variables=False,
        max_request_body_size="never",
        before_send=_sanitize_sentry_event,
        before_send_transaction=_sanitize_sentry_event,
    )

from fastapi import FastAPI

from app.api.analyze_routes import router as analyze_router
from app.api.ats_routes import router as ats_router
from app.api.chat_routes import minimal_chat_router, router as chat_router
from app.api.embed_routes import router as embed_router
from app.api.jobs_routes import router as jobs_router
from app.api.match_routes import router as match_router

app = FastAPI(title="CareerMatch AI Backend", version="0.2.0")

app.include_router(ats_router)
app.include_router(match_router)
app.include_router(analyze_router)
app.include_router(embed_router)
app.include_router(chat_router)
app.include_router(minimal_chat_router)
app.include_router(jobs_router)


@app.get("/health")
def health() -> dict:
    return {"status": "ok", "rules_version": RULES_VERSION}
