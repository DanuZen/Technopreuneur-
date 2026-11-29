import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.contract.schemas import AnalyzeResponse
from app.llm.mock_provider import MockLLMProvider
from app.main import app

TEST_TOKEN = "token-uji-untuk-pytest"
ENDPOINT = "/internal/v1/cv/analyze"
HEADERS = {"X-Internal-Token": TEST_TOKEN}
DOCX_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
EXAMPLES = Path(__file__).resolve().parents[1] / "docs" / "contract" / "examples"
DIM = 1536


class FakeEmbedder:
    def embed(self, texts):
        return [[0.0] * DIM for _ in texts]


class BrokenEmbedder:
    def embed(self, texts):
        raise RuntimeError("kuota")


class BrokenProvider:
    name = "broken"

    def generate_json(self, system_prompt, user_prompt):
        raise RuntimeError("gagal")


@pytest.fixture
def client(monkeypatch):
    import app.api.security as sec
    monkeypatch.setattr(sec, "INTERNAL_TOKEN", TEST_TOKEN)
    monkeypatch.setattr("app.api.analyze_routes.get_provider", lambda: MockLLMProvider())
    monkeypatch.setattr("app.api.analyze_routes.GeminiEmbedder", FakeEmbedder)
    return TestClient(app)


def _docx(tmp_path, lines):
    from docx import Document
    d = Document()
    for line in lines:
        d.add_paragraph(line)
    path = tmp_path / "cv.docx"
    d.save(path)
    return path.read_bytes()


def _post(client, tmp_path, lines=("Budi Santoso", "budi@example.com")):
    content = _docx(tmp_path, list(lines))
    return client.post(
        ENDPOINT,
        files={"file": ("cv.docx", content, DOCX_TYPE)},
        headers=HEADERS,
    )


def _example():
    return json.loads((EXAMPLES / "analyze_response.json").read_text(encoding="utf-8"))


# --- Autentikasi ---

def test_requires_internal_token(client, tmp_path):
    content = _docx(tmp_path, ["Budi"])
    r = client.post(ENDPOINT, files={"file": ("cv.docx", content, DOCX_TYPE)})
    assert r.status_code == 401


def test_accepts_correct_token(client, tmp_path):
    r = _post(client, tmp_path)
    assert r.status_code == 200
    AnalyzeResponse.model_validate(r.json())


# --- Embedding berhasil ---

def test_embedding_works_gives_ready_vector(client, tmp_path):
    body = _post(client, tmp_path).json()
    assert body["matches_status"] == "ready_vector"
    assert len(body["cv_embedding"]) == DIM


def test_sanitized_text_excludes_sensitive_value(client, tmp_path):
    body = _post(client, tmp_path, lines=(
        "Budi Santoso", "Tanggal Lahir: 12 Maret 1999", "budi@example.com",
    )).json()
    assert "12 Maret 1999" not in body["sanitized_text"]
    assert "budi@example.com" in body["sanitized_text"]


# --- Embedding gagal: respons tetap 200 ---

def test_embedding_failure_returns_200_unavailable(client, tmp_path, monkeypatch):
    monkeypatch.setattr("app.api.analyze_routes.GeminiEmbedder", BrokenEmbedder)
    r = _post(client, tmp_path)
    assert r.status_code == 200
    body = r.json()
    assert body["matches_status"] == "unavailable"
    assert body["cv_embedding"] == []
    AnalyzeResponse.model_validate(body)


def test_embedding_failure_keeps_ats_and_dimensions(client, tmp_path, monkeypatch):
    monkeypatch.setattr("app.api.analyze_routes.GeminiEmbedder", BrokenEmbedder)
    body = _post(client, tmp_path).json()
    assert body["ats"]["overall_score"] is not None
    assert len(body["public_dimensions"]) == 5


def test_advice_failure_keeps_embedding(client, tmp_path, monkeypatch):
    monkeypatch.setattr("app.api.analyze_routes.get_provider", lambda: BrokenProvider())
    body = _post(client, tmp_path).json()
    assert body["advice_status"] == "unavailable"
    assert body["advice"] is None
    assert body["matches_status"] == "ready_vector"
    assert len(body["cv_embedding"]) == DIM


# --- Validasi kontrak ---

def test_example_response_validates():
    AnalyzeResponse.model_validate(_example())


def test_example_is_unavailable_state():
    data = _example()
    assert data["matches_status"] == "unavailable"
    assert data["cv_embedding"] == []


def test_non_empty_embedding_rejected_when_unavailable():
    data = _example()
    data["cv_embedding"] = [0.0] * 100
    with pytest.raises(ValidationError):
        AnalyzeResponse.model_validate(data)


def test_ready_vector_requires_1536_dimensions():
    data = _example()
    data["matches_status"] = "ready_vector"
    data["cv_embedding"] = [0.0] * 100
    with pytest.raises(ValidationError):
        AnalyzeResponse.model_validate(data)


def test_ready_vector_accepts_1536_dimensions():
    data = _example()
    data["matches_status"] = "ready_vector"
    data["cv_embedding"] = [0.0] * DIM
    AnalyzeResponse.model_validate(data)


def test_ready_vector_without_embedding_rejected():
    data = _example()
    data["matches_status"] = "ready_vector"
    with pytest.raises(ValidationError):
        AnalyzeResponse.model_validate(data)


def test_ready_local_requires_empty_embedding():
    data = _example()
    data["matches_status"] = "ready_local"
    data["cv_embedding"] = [0.0] * DIM
    with pytest.raises(ValidationError):
        AnalyzeResponse.model_validate(data)
    data["cv_embedding"] = []
    AnalyzeResponse.model_validate(data)