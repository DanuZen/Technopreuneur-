import pytest
from fastapi.testclient import TestClient

from app.llm.fallback import FallbackProvider
from app.llm.mock_provider import MockLLMProvider
from app.main import app

TEST_TOKEN = "token-uji-untuk-pytest"
ENDPOINT = "/internal/v1/cv/analyze"
HEADERS = {"X-Internal-Token": TEST_TOKEN}
DOCX_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"

GEMINI_JSON = (
    '{"summary": "CV sudah cukup baik untuk dibaca ATS.", '
    '"suggestions": [{"dimension": "sections", "priority": "high", '
    '"text": "Tambahkan section Pendidikan dengan heading standar.", "evidence": null}]}'
)


class FakeGemini:
    name = "gemini"

    def generate_json(self, system_prompt, user_prompt):
        return GEMINI_JSON


class Quota429:
    """Meniru Gemini yang kuotanya habis. FallbackProvider menangkap semua exception."""
    name = "gemini"

    def generate_json(self, system_prompt, user_prompt):
        raise RuntimeError("429 RESOURCE_EXHAUSTED")


class AlwaysFails:
    name = "gemini"

    def generate_json(self, system_prompt, user_prompt):
        raise RuntimeError("gagal")


class FakeEmbedder:
    def embed(self, texts):
        return [[0.0] * 1536 for _ in texts]


@pytest.fixture
def client(monkeypatch):
    import app.api.security as sec
    monkeypatch.setattr(sec, "INTERNAL_TOKEN", TEST_TOKEN)
    monkeypatch.setattr("app.api.analyze_routes.GeminiEmbedder", FakeEmbedder)
    return TestClient(app)


def _docx_bytes(tmp_path):
    from docx import Document
    d = Document()
    for line in [
        "Budi Santoso",
        "budi@example.com",
        "Pengalaman Kerja",
        "• Menaikkan throughput sebesar 40%",
        "Pendidikan",
        "S1 Informatika",
    ]:
        d.add_paragraph(line)
    path = tmp_path / "cv.docx"
    d.save(path)
    return path.read_bytes()


def _post(client, tmp_path):
    return client.post(
        ENDPOINT,
        files={"file": ("cv.docx", _docx_bytes(tmp_path), DOCX_TYPE)},
        headers=HEADERS,
    )


def test_gemini_answer_is_labelled_gemini(client, tmp_path, monkeypatch):
    monkeypatch.setattr("app.api.analyze_routes.get_provider", lambda: FakeGemini())
    body = _post(client, tmp_path).json()
    assert body["advice_source"] == "gemini"
    assert body["advice_status"] == "ok"
    assert body["advice"]["is_mock"] is False


def test_quota_falls_back_to_rules(client, tmp_path, monkeypatch):
    chain = FallbackProvider([Quota429(), MockLLMProvider()])
    monkeypatch.setattr("app.api.analyze_routes.get_provider", lambda: chain)
    body = _post(client, tmp_path).json()
    assert body["advice_source"] == "rules"
    assert body["advice_status"] == "ok"
    assert body["advice"]["is_mock"] is True


def test_all_providers_fail_keeps_ats(client, tmp_path, monkeypatch):
    chain = FallbackProvider([AlwaysFails()])
    monkeypatch.setattr("app.api.analyze_routes.get_provider", lambda: chain)
    r = _post(client, tmp_path)
    assert r.status_code == 200
    body = r.json()
    assert body["advice_source"] == "unavailable"
    assert body["advice"] is None
    assert body["ats"]["overall_score"] is not None