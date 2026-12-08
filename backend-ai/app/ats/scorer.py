import re
from functools import lru_cache
from pathlib import Path
from typing import Optional

import yaml

from app.ats.checks import run_document_checks
from app.ats.schema import (
    ATSCheckResult,
    ATSDimension,
    ATSIssue,
    DimensionName,
    DocumentFlags,
    Severity,
)
from app.ingestion.models import ExtractedDocument
from app.matching.keywords import extract_skills, label_for

WEIGHTS: dict[DimensionName, float] = {
    DimensionName.READABILITY: 0.25,
    DimensionName.SECTIONS: 0.20,
    DimensionName.KEYWORDS: 0.25,
    DimensionName.CONTENT: 0.20,
    DimensionName.CONTACT_LENGTH: 0.10,
}

PENALTY: dict[Severity, int] = {
    Severity.CRITICAL: 40,
    Severity.WARNING: 15,
    Severity.INFO: 5,
}

HEADING_ALIASES_PATH = Path(__file__).resolve().parents[1] / "resources" / "heading_aliases.yaml"

DEFAULT_REQUIRED_SECTIONS: dict[str, list[str]] = {
    "experience": ["pengalaman kerja", "riwayat pekerjaan", "pengalaman", "work experience", "experience"],
    "education": ["pendidikan", "riwayat pendidikan", "education"],
    "skills": ["keterampilan", "kemampuan", "keahlian", "skills"],
}


@lru_cache(maxsize=1)
def _load_required_sections() -> dict[str, list[str]]:
    if HEADING_ALIASES_PATH.exists():
        with HEADING_ALIASES_PATH.open(encoding="utf-8") as f:
            loaded = yaml.safe_load(f) or {}
        if isinstance(loaded, dict) and loaded:
            return {k: [str(v).lower() for v in vals] for k, vals in loaded.items()}
    return DEFAULT_REQUIRED_SECTIONS


BULLET_RE = re.compile(r"^\s*(?:[•\-\*▪◦‣–—]|\d+[.)])\s+")
EMAIL_RE = re.compile(r"[\w.+-]+@[\w-]+\.[\w.]+")
PHONE_RE = re.compile(r"(?:\+\d{1,3}[\s.-]?|0)\(?\d{2,4}\)?[\s.-]?\d{3,4}[\s.-]?\d{3,5}")
YEAR_RE = re.compile(r"\b(?:19\d{2}|20\d{2})\b")
PORTFOLIO_URL_RE = re.compile(r"(?:https?://|github\.com/|linkedin\.com/)[^\s]+", re.IGNORECASE)
FIRST_PERSON_RE = re.compile(r"(?:\b(?i:saya|aku|gue|beta|my|myself)\b|\bI\b)")
LEADERSHIP_HEADING_RE = re.compile(
    r"^\s*(?:leadership(?:\s*&\s*activities)?|aktivitas|organisasi|kepemimpinan|pengalaman\s+organisasi|proyek|projects?)\b",
    re.IGNORECASE,
)
METRIC_UNIT_RE = re.compile(
    r"(?:\d+(?:[.,]\d+)?\s*(?:%|persen|x|\+|k\b|rb\b|jt\b|ribu|juta|miliar|orang|pengguna|user|users|klien|client|pelanggan|proyek|project|fitur|modul|layanan|service|tim|team|peserta|jam|menit|detik|ms|hari|minggu|bulan|tahun|ipk|gpa|poin|skor|dokumen|perusahaan)|\bRp\s*\d+|\$\s*\d+)",
    re.IGNORECASE,
)
ACTION_VERBS = frozenset({
    "membangun", "mengembangkan", "merancang", "mengelola", "memimpin",
    "menurunkan", "meningkatkan", "menyusun", "menangani", "mengintegrasikan",
    "mengimplementasikan", "menerapkan", "mengoptimalkan", "menganalisis",
    "menyelesaikan", "melatih", "mengkoordinasikan", "mengatur", "mengurangi",
    "mempercepat", "membuat", "mengotomasi", "menguji", "mendokumentasikan",
    "built", "developed", "designed", "managed", "led", "reduced",
    "increased", "improved", "implemented", "automated", "maintained",
    "configured", "analyzed", "facilitated", "refactored", "created",
    "delivered", "launched", "optimized", "assisted",
})

SECTION_LABELS_ID: dict[str, str] = {
    "education": "Pendidikan",
    "experience": "Pengalaman Kerja",
    "skills": "Keahlian",
}


def _has_measurable_metric(line: str) -> bool:
    if METRIC_UNIT_RE.search(line):
        return True
    for m in re.finditer(r"\b\d+(?:[.,]\d+)?\b", line):
        val = float(m.group(0).replace(",", "."))
        # Jangan anggap angka tahun kalender (misal 2024) sebagai metrik pencapaian
        if not (1980 <= val <= 2035 and "." not in m.group(0) and "," not in m.group(0)):
            return True
    return False


def _starts_with_action_verb(bullet_line: str) -> bool:
    clean = BULLET_RE.sub("", bullet_line).strip()
    if not clean:
        return False
    first_word = clean.split(" ", 1)[0].lower().strip(".,:;()[]")
    return first_word in ACTION_VERBS


def _penalty_score(issues: list[ATSIssue], dimension: DimensionName) -> int:
    total = sum(PENALTY[i.severity] for i in issues if i.dimension == dimension)
    return max(0, 100 - total)


def _detect_sections(lines: list[str]) -> set[str]:
    required = _load_required_sections()
    found: set[str] = set()
    for line in lines:
        norm = re.sub(r"\([^)]*\)", "", line).strip().rstrip(":").strip().lower()
        if not norm or len(norm) > 40:
            continue
        for section, aliases in required.items():
            if any(norm.startswith(alias) for alias in aliases):
                found.add(section)
    return found


def _sections_dimension(lines: list[str]) -> tuple[int, list[str], list[ATSIssue]]:
    required = _load_required_sections()
    found = _detect_sections(lines)
    missing = set(required) - found
    score = round(100 * (len(required) - len(missing)) / len(required))

    issues = [
        ATSIssue(
            code=f"MISSING_SECTION_{name.upper()}",
            severity=Severity.WARNING,
            dimension=DimensionName.SECTIONS,
            message=f"Section {name} tidak terdeteksi. Gunakan heading standar, misalnya "
                    f"{required[name][0].title()}.",
        )
        for name in sorted(missing)
    ]
    return score, sorted(found), issues


def _content_dimension(lines: list[str]) -> tuple[int, int, int, int, list[ATSIssue]]:
    bullets = [line for line in lines if BULLET_RE.match(line)]
    if not bullets:
        return 40, 0, 0, 0, [ATSIssue(
            code="NO_BULLET_POINTS",
            severity=Severity.INFO,
            dimension=DimensionName.CONTENT,
            message="Tidak ada poin-poin pengalaman. Gunakan bullet untuk menjabarkan pencapaian terukur.",
        )]

    with_metric = sum(1 for b in bullets if _has_measurable_metric(b))
    action_hits = sum(1 for b in bullets if _starts_with_action_verb(b))
    ratio = with_metric / len(bullets)
    score = round(100 * ratio)

    issues: list[ATSIssue] = []
    if ratio < 0.3:
        issues.append(ATSIssue(
            code="LOW_METRIC_USAGE",
            severity=Severity.WARNING,
            dimension=DimensionName.CONTENT,
            message=f"Baru {with_metric} dari {len(bullets)} poin pengalaman yang mencantumkan angka atau metrik dampak terukur.",
        ))
    if len(bullets) >= 3 and action_hits / len(bullets) < 0.5:
        issues.append(ATSIssue(
            code="WEAK_ACTION_VERBS",
            severity=Severity.INFO,
            dimension=DimensionName.CONTENT,
            message=f"Baru {action_hits} dari {len(bullets)} poin diawali kata kerja aktif (seperti Mengembangkan, Membangun, Meningkatkan).",
        ))
    return score, len(bullets), with_metric, action_hits, issues


def _keyword_dimension(text: str, jd_keywords: list[str]) -> tuple[Optional[int], list[ATSIssue]]:
    if not jd_keywords:
        return None, []

    keywords = [k.strip().lower() for k in jd_keywords if k.strip()]
    if not keywords:
        return None, []

    matched = [
        k
        for k in keywords
        if re.search(rf"(?<![a-z0-9+#]){re.escape(k)}(?![a-z0-9+#])", text, re.IGNORECASE)
    ]
    score = round(100 * len(matched) / len(keywords))

    issues: list[ATSIssue] = []
    if score < 50:
        missing = [k for k in keywords if k not in matched][:5]
        issues.append(ATSIssue(
            code="KEYWORD_GAP",
            severity=Severity.WARNING,
            dimension=DimensionName.KEYWORDS,
            message=f"Kecocokan dengan lowongan rendah. Kata kunci yang belum muncul: {', '.join(missing)}.",
        ))
    return score, issues


def _build_strengths(
    readability: int,
    sections_score: int,
    detected_sections: list[str],
    content_score: int,
    bullet_count: int,
    metric_bullets: int,
    action_bullets: int,
    contact_score: int,
    detected_skills: set[str],
    word_count: int,
    flags: DocumentFlags,
) -> list[str]:
    strengths: list[str] = []
    if readability >= 85 and not flags.has_multi_column and not flags.has_table:
        strengths.append(
            f"Tata letak 1-kolom bersih tanpa tabel rumit ({flags.page_count} halaman, {word_count} kata) sehingga optimal dibaca mesin ATS."
        )
    if sections_score == 100 and detected_sections:
        sec_names = ", ".join(SECTION_LABELS_ID.get(s, s.title()) for s in detected_sections)
        strengths.append(
            f"Seluruh bagian utama CV terstruktur lengkap ({sec_names})."
        )
    if content_score >= 70 and bullet_count > 0:
        strengths.append(
            f"{metric_bullets} dari {bullet_count} poin pengalaman sudah mencantumkan metrik angka terukur ({action_bullets} diawali kata kerja aktif)."
        )
    if contact_score >= 85 and flags.has_contact_info:
        strengths.append(
            "Informasi kontak profesional (email/telepon) tercantum jelas di badan utama dokumen."
        )
    if len(detected_skills) >= 3:
        top_labels = [label_for(s) for s in sorted(detected_skills)[:5]]
        strengths.append(
            f"Terdeteksi {len(detected_skills)} kata kunci keahlian yang relevan dengan industri ({', '.join(top_labels)})."
        )
    if not strengths and not flags.is_scanned and not flags.is_empty:
        strengths.append(
            f"Dokumen berbasis teks digital ({word_count} kata) berhasil diekstrak dan siap ditingkatkan."
        )
    return strengths


def _harvard_structure_and_format_checks(
    doc: ExtractedDocument,
    text: str,
    lines: list[str],
    detected_sections: list[str],
    bullet_count: int,
    word_count: int,
) -> list[ATSIssue]:
    """Validate uploaded CV text against Harvard 1-column ATS structural & formatting criteria."""
    if doc.is_scanned or doc.is_empty or not text.strip():
        return []

    extra_issues: list[ATSIssue] = []

    if word_count >= 50 and bullet_count == 0:
        extra_issues.append(ATSIssue(
            code="UNSTRUCTURED_NO_BULLETS",
            severity=Severity.WARNING,
            dimension=DimensionName.READABILITY,
            message="Pengalaman/aktivitas masih berbentuk paragraf tanpa poin bullet (- atau •) standar Harvard ATS.",
        ))

    if word_count >= 40 and len(detected_sections) < 2:
        extra_issues.append(ATSIssue(
            code="NO_SECTION_HEADINGS",
            severity=Severity.WARNING,
            dimension=DimensionName.READABILITY,
            message="Judul seksi standar ATS (Pendidikan, Pengalaman Kerja, Keahlian) belum terdeteksi lengkap.",
        ))

    text_no_links = PORTFOLIO_URL_RE.sub(" ", EMAIL_RE.sub(" ", text))
    pronoun_hits = len(FIRST_PERSON_RE.findall(text_no_links))
    if pronoun_hits >= 2:
        extra_issues.append(ATSIssue(
            code="FIRST_PERSON_PRONOUNS",
            severity=Severity.INFO,
            dimension=DimensionName.READABILITY,
            message="Ditemukan kata ganti orang pertama ('saya'/'I'). Standar Harvard menyarankan frasa poin diawali kata kerja aksi.",
        ))

    if word_count >= 40 and not YEAR_RE.search(text):
        extra_issues.append(ATSIssue(
            code="MISSING_GRADUATION_YEAR",
            severity=Severity.INFO,
            dimension=DimensionName.CONTACT_LENGTH,
            message="Tahun kelulusan atau rentang tahun pengalaman belum tercantum di CV.",
        ))

    has_leadership = any(LEADERSHIP_HEADING_RE.match(ln.strip()) for ln in lines) or bool(
        PORTFOLIO_URL_RE.search(text)
    )
    if word_count >= 40 and not has_leadership:
        extra_issues.append(ATSIssue(
            code="MISSING_LEADERSHIP_SECTION",
            severity=Severity.INFO,
            dimension=DimensionName.CONTACT_LENGTH,
            message="Bagian Kepemimpinan/Aktivitas/Proyek (Leadership & Activities) atau tautan portofolio belum tercantum.",
        ))

    return extra_issues


def evaluate_cv(doc: ExtractedDocument, jd_keywords: Optional[list[str]] = None) -> ATSCheckResult:
    text = doc.plain_text
    lines = text.splitlines()
    word_count = len(text.split())

    doc_issues = run_document_checks(doc)
    sections_score, detected, section_issues = _sections_dimension(lines)
    content_score, bullet_count, metric_bullets, action_bullets, content_issues = _content_dimension(lines)
    keyword_score, keyword_issues = _keyword_dimension(text, jd_keywords or [])
    harvard_issues = _harvard_structure_and_format_checks(
        doc, text, lines, detected, bullet_count, word_count
    )

    issues = doc_issues + harvard_issues + section_issues + content_issues + keyword_issues
    readability = _penalty_score(issues, DimensionName.READABILITY)
    contact_score = _penalty_score(issues, DimensionName.CONTACT_LENGTH)

    detected_skills = extract_skills(text)
    general_skill_score = min(98, 60 + len(detected_skills) * 7) if detected_skills else 55

    scores: dict[DimensionName, Optional[int]] = {
        DimensionName.READABILITY: readability,
        DimensionName.SECTIONS: sections_score,
        DimensionName.KEYWORDS: keyword_score,
        DimensionName.CONTENT: content_score,
        DimensionName.CONTACT_LENGTH: contact_score,
    }

    dimensions = [
        ATSDimension(name=name, score=scores[name], weight=WEIGHTS[name])
        for name in DimensionName
    ]

    available = [d for d in dimensions if d.score is not None]
    total_weight = sum(d.weight for d in available)
    overall = round(sum(d.score * d.weight for d in available) / total_weight)

    codes = {i.code for i in issues}
    flags = DocumentFlags(
        is_scanned=doc.is_scanned,
        is_empty=doc.is_empty,
        has_multi_column="MULTI_COLUMN_LAYOUT" in codes,
        has_table=doc.has_tables,
        has_image=doc.has_images,
        has_contact_info=bool(EMAIL_RE.search(text) or PHONE_RE.search(text)),
        page_count=doc.page_count,
        char_count=doc.char_count,
    )

    strengths = _build_strengths(
        readability=readability,
        sections_score=sections_score,
        detected_sections=detected,
        content_score=content_score,
        bullet_count=bullet_count,
        metric_bullets=metric_bullets,
        action_bullets=action_bullets,
        contact_score=contact_score,
        detected_skills=detected_skills,
        word_count=word_count,
        flags=flags,
    )

    return ATSCheckResult(
        overall_score=overall,
        general_skill_score=general_skill_score,
        dimensions=dimensions,
        flags=flags,
        issues=issues,
        strengths=strengths,
        detected_sections=detected,
    )
