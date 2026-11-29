import re

ACTION_VERBS = frozenset({
    "membangun", "mengembangkan", "merancang", "mengelola", "memimpin",
    "menurunkan", "meningkatkan", "menyusun", "menangani", "mengintegrasikan",
    "mengimplementasikan", "menerapkan", "mengoptimalkan", "menganalisis",
    "menyelesaikan", "melatih", "mengkoordinasikan", "mengatur",
    "built", "developed", "designed", "managed", "led", "reduced",
    "increased", "improved", "implemented", "automated", "maintained",
    "configured", "analyzed", "facilitated", "refactored", "created",
    "delivered", "launched", "optimized", "assisted",
})
BULLET_RE = re.compile(r"^\s*[•\-*]\s+")
MIN_BULLETS = 3

def _item(key: str, label: str, score: int | None, reason_if_missing: str) -> dict:
    available = score is not None
    return {
        "key": key,
        "label": label,
        "score": score,
        "available": available,
        "reason": None if available else reason_if_missing,
    }


def language_clarity(sanitized_text: str) -> int | None:
    bullets = [
        BULLET_RE.sub("", line).strip()
        for line in sanitized_text.splitlines()
        if BULLET_RE.match(line)
    ]
    if len(bullets) < MIN_BULLETS:
        return None
    hits = sum(
        1 for b in bullets
        if b.split(" ", 1)[0].lower().strip(".,:;") in ACTION_VERBS
    )
    return round(100 * hits / len(bullets))


def to_public_dimensions(
    ats_dims: list[dict],
    sanitized_text: str,
    relevance: int | None = None,
) -> list[dict]:
    by_name = {d["name"]: d["score"] for d in ats_dims}
    completeness = round((by_name["sections"] + by_name["contact_length"]) / 2)
    return [
        _item("structure", "Struktur & Format ATS", by_name["readability"], "belum tersedia"),
        _item("language", "Kejelasan Bahasa", language_clarity(sanitized_text),
              "poin pengalaman terlalu sedikit untuk dinilai"),
        _item("impact", "Dampak Terukur", by_name["content"], "belum tersedia"),
        _item("skill_relevance", "Relevansi Skill", relevance,
              "menunggu pencocokan lowongan"),
        _item("profile_completeness", "Kelengkapan Profil", completeness, "belum tersedia"),
    ]


def with_relevance(public: list[dict], score: int | None) -> list[dict]:
    return [
        _item("skill_relevance", "Relevansi Skill", score, "menunggu pencocokan lowongan")
        if d["key"] == "skill_relevance" else d
        for d in public
    ]
