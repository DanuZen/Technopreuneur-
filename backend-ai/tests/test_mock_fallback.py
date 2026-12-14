from app.llm import gemini_provider as gp
from app.llm.fallback import FallbackProvider


class GeminiGagal:
    name = "gemini"

    def generate_json(self, system_prompt, user_prompt):
        raise RuntimeError("429 RESOURCE_EXHAUSTED")


def test_mock_menjawab_saat_gemini_gagal(monkeypatch):
    monkeypatch.setattr(gp, "GEMINI_API_KEY", "kunci-palsu")
    monkeypatch.setattr(gp, "LLM_ALLOW_MOCK", True)
    monkeypatch.setattr(gp.GeminiProvider, "generate_json",
                        lambda self, s, u: (_ for _ in ()).throw(RuntimeError("429")))
    chain = gp.get_provider()
    out = chain.generate_json("sistem", "pengguna")
    assert out
    assert chain.name == "mock"


def test_tanpa_mock_tetap_gagal_jika_gemini_habis(monkeypatch):
    monkeypatch.setattr(gp, "GEMINI_API_KEY", "kunci-palsu")
    monkeypatch.setattr(gp, "LLM_ALLOW_MOCK", False)
    monkeypatch.setattr(gp.GeminiProvider, "generate_json",
                        lambda self, s, u: (_ for _ in ()).throw(RuntimeError("429")))
    chain = gp.get_provider()
    try:
        chain.generate_json("sistem", "pengguna")
        assert False, "seharusnya gagal"
    except RuntimeError:
        pass
