from typing import Literal

IssueCode = Literal[
    "LOW_METRIC_USAGE",
    "MISSING_SECTION_EXPERIENCE",
    "MISSING_SECTION_SKILLS",
    "MISSING_SECTION_EDUCATION",
    "TABLE_DETECTED",
    "MULTI_COLUMN_LAYOUT",
    "EMAIL_MISSING",
    "CONTACT_IN_HEADER_FOOTER",
    "PHONE_MISSING",
    "TOO_SHORT",
    "NO_BULLET_POINTS",
]

DimKey = Literal[
    "structure",
    "language",
    "impact",
    "skill_relevance",
    "profile_completeness",
]

# Satu-satunya sumber teks saran. Klien tidak pernah mengirim teks bebas.
ISSUE_MESSAGES: dict[str, str] = {
    "LOW_METRIC_USAGE": "Tambahkan angka atau hasil terukur pada poin pengalaman.",
    "MISSING_SECTION_EXPERIENCE": "Tambahkan section 'Pengalaman Kerja' dengan heading yang jelas.",
    "MISSING_SECTION_SKILLS": "Tambahkan section 'Keterampilan' yang berisi daftar skill.",
    "MISSING_SECTION_EDUCATION": "Tambahkan section 'Pendidikan' dengan heading standar.",
    "TABLE_DETECTED": "Ganti tabel dengan teks biasa agar mudah dibaca ATS.",
    "MULTI_COLUMN_LAYOUT": "Gunakan satu kolom agar urutan teks terbaca dengan benar.",
    "EMAIL_MISSING": "Cantumkan email di badan utama CV.",
    "CONTACT_IN_HEADER_FOOTER": "Pindahkan kontak dari header ke badan utama CV.",
    "PHONE_MISSING": "Cantumkan nomor telepon.",
    "TOO_SHORT": "Tambahkan detail pengalaman dan keterampilan.",
    "NO_BULLET_POINTS": "Gunakan bullet untuk menjabarkan pencapaian.",
}

# Label diambil dari server, bukan dari klien.
DIMENSION_LABELS: dict[str, str] = {
    "structure": "Struktur & Format ATS",
    "language": "Kejelasan Bahasa",
    "impact": "Dampak Terukur",
    "skill_relevance": "Relevansi Skill",
    "profile_completeness": "Kelengkapan Profil",
}

UNAVAILABLE_REASON: dict[str, str] = {
    "language": "poin pengalaman terlalu sedikit untuk dinilai",
    "skill_relevance": "menunggu pencocokan lowongan",
}
DEFAULT_UNAVAILABLE = "belum tersedia"