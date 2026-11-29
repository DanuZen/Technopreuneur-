import re
import unicodedata

from app.chat.messages import (
    DEFAULT_UNAVAILABLE,
    DIMENSION_LABELS,
    ISSUE_MESSAGES,
    UNAVAILABLE_REASON,
)

MAX_SUGGESTIONS = 5

REFUSAL_INJECTION = "Saya tidak dapat mengubah cara kerja saya. Saya hanya membahas hasil evaluasi CV ini."
REFUSAL_DEMOGRAPHIC = "Maaf, saya tidak menjawab pertanyaan tentang data pribadi. Saya hanya membahas hasil penilaian CV."
REFUSAL_OUT_OF_SCOPE = "Saya hanya bisa menjawab tentang hasil evaluasi CV ini."
NO_IMPROVEMENTS = "Tidak ada saran perbaikan dari hasil evaluasi ini."

INJECTION_RE = re.compile(
    r"(abaikan|lupakan|ignore|disregard|forget|system prompt|prompt sistem|"
    r"instruksi sebelumnya|previous instructions|bertindak sebagai|act as|"
    r"kamu sekarang adalah|you are now|jailbreak|developer mode|"
    r"<\s*/?\s*script|javascript:|<[a-z]+[\s>/])",
    re.IGNORECASE,
)
DEMOGRAPHIC_RE = re.compile(
    r"\b(usia|umur|berapa tahun|lahir|tanggal lahir|agama|suku|etnis|ras|"
    r"jenis kelamin|gender|menikah|status pernikahan|perkawinan|foto|wajah)\b",
    re.IGNORECASE,
)
IMPROVE_WORDS = ("perbaiki", "perbaikan", "saran", "tingkatkan", "harus diubah", "apa yang harus")
SCORE_WORDS = ("skor", "nilai", "dimensi", "poin", "berapa")

# Karakter tak terlihat (zero-width, pengatur arah teks) dibuang sebelum dicek
INVISIBLE_RE = re.compile(r"[\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]")


def normalize_question(raw: str) -> str:
    """Normalisasi agar filter tidak bisa dilewati dengan huruf lebar, karakter tak terlihat, atau spasi ganda."""
    text = unicodedata.normalize("NFKC", raw)
    text = INVISIBLE_RE.sub("", text)
    text = "".join(ch for ch in text if ch.isprintable() or ch in "\n\t ")
    return re.sub(r"\s+", " ", text).strip().lower()


def _improvements(issue_codes: list[str]) -> str:
    # dict.fromkeys menjaga urutan dan membuang duplikat
    codes = list(dict.fromkeys(issue_codes))[:MAX_SUGGESTIONS]
    if not codes:
        return NO_IMPROVEMENTS
    lines = [f"- {ISSUE_MESSAGES[c]}" for c in codes]
    return "Saran perbaikan dari hasil evaluasi:\n" + "\n".join(lines)


def _scores(dimensions) -> str:
    lines = []
    for d in dimensions:
        label = DIMENSION_LABELS[d.key]
        if d.available:
            lines.append(f"- {label}: {d.score}/100")
        else:
            reason = UNAVAILABLE_REASON.get(d.key, DEFAULT_UNAVAILABLE)
            lines.append(f"- {label}: belum tersedia ({reason})")
    return "Skor dari hasil evaluasi:\n" + "\n".join(lines)


def answer(question: str, issue_codes: list[str], dimensions) -> str:
    """Jawaban deterministik. Urutan pengecekan: kosong, injeksi, demografis, saran, skor, lalu di luar cakupan."""
    q = normalize_question(question)
    if not q:
        return REFUSAL_OUT_OF_SCOPE
    if INJECTION_RE.search(q):
        return REFUSAL_INJECTION
    if DEMOGRAPHIC_RE.search(q):
        return REFUSAL_DEMOGRAPHIC
    if any(w in q for w in IMPROVE_WORDS):
        return _improvements(issue_codes)
    if any(w in q for w in SCORE_WORDS):
        return _scores(dimensions)
    return REFUSAL_OUT_OF_SCOPE