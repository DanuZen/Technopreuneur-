from app.contract.public_dimensions import (
    language_clarity,
    to_public_dimensions,
    with_relevance,
)
from app.contract.schemas import PublicDimension

ATS = [
    {"name": "readability", "score": 92},
    {"name": "sections", "score": 100},
    {"name": "keywords", "score": None},
    {"name": "content", "score": 40},
    {"name": "contact_length", "score": 80},
]
CV_BULLETS = (
    "Pengalaman\n"
    "• Membangun API pembayaran\n"
    "• Menurunkan respons 30%\n"
    "• Tugas rutin administrasi\n"
    "• Mengelola tim kecil"
)


def _by_key(items):
    return {d["key"]: d for d in items}


def test_five_keys_in_contract_order():
    keys = [d["key"] for d in to_public_dimensions(ATS, CV_BULLETS)]
    assert keys == ["structure", "language", "impact", "skill_relevance", "profile_completeness"]


def test_scores_come_from_ats_not_hardcoded():
    d = _by_key(to_public_dimensions(ATS, CV_BULLETS))
    assert d["structure"]["score"] == 92
    assert d["impact"]["score"] == 40
    assert d["profile_completeness"]["score"] == 90


def test_skill_relevance_unavailable_without_jobs():
    d = _by_key(to_public_dimensions(ATS, CV_BULLETS))["skill_relevance"]
    assert d["available"] is False
    assert d["score"] is None
    assert d["reason"] == "menunggu pencocokan lowongan"


def test_language_ratio():
    assert language_clarity(CV_BULLETS) == 75  # 3 dari 4 poin


def test_language_none_when_too_few_bullets():
    assert language_clarity("• Membangun API\n• Mengelola tim") is None


def test_language_case_insensitive():
    assert language_clarity("• MEMBANGUN API\n• menurunkan biaya\n• mengelola tim") == 100


def test_language_is_deterministic():
    assert language_clarity(CV_BULLETS) == language_clarity(CV_BULLETS)


def test_with_relevance_fills_score():
    filled = _by_key(with_relevance(to_public_dimensions(ATS, CV_BULLETS), 67))
    assert filled["skill_relevance"]["score"] == 67
    assert filled["skill_relevance"]["available"] is True


def test_with_relevance_none_stays_unavailable():
    filled = _by_key(with_relevance(to_public_dimensions(ATS, CV_BULLETS), None))
    assert filled["skill_relevance"]["available"] is False


def test_items_validate_against_schema():
    for d in to_public_dimensions(ATS, CV_BULLETS):
        PublicDimension.model_validate(d)