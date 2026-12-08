import re
from typing import Optional

from pydantic import BaseModel, Field

from app.matching.keywords import extract_skills, label_for

SOFT_SKILL_CANONS = {
    "komunikasi",
    "kepemimpinan",
    "project_management",
    "layanan_pelanggan",
    "bahasa_inggris",
}

TOOL_SKILL_CANONS = {
    "docker",
    "kubernetes",
    "git",
    "github",
    "linux",
    "aws",
    "figma",
    "canva",
    "excel",
    "microsoft_office",
    "powerpoint",
    "jest",
    "cypress",
    "mlflow",
}

EMAIL_RE = re.compile(r"[\w.+-]+@[\w-]+\.[\w.]+")
PHONE_RE = re.compile(r"(?:\+\d{1,3}[\s.-]?|0)\(?\d{2,4}\)?[\s.-]?\d{3,4}[\s.-]?\d{3,5}")
URL_RE = re.compile(r"(?:https?://|github\.com/|linkedin\.com/)[^\s,;)]+", re.IGNORECASE)
GPA_RE = re.compile(r"(?:IPK|GPA)\s*[:\-]?\s*([0-4][.,]\d{1,2}(?:\s*/\s*4(?:[.,]0{1,2})?)?)", re.IGNORECASE)
LANGUAGE_RE = re.compile(r"\b(Bahasa\s+Indonesia|Bahasa\s+Inggris|English|Indonesian|Mandarin|Japanese|Arabic)\b", re.IGNORECASE)
YEAR_RE = re.compile(r"\b(19\d{2}|20\d{2})\b")
DEGREE_RE = re.compile(
    r"\b(S1|S2|D3|D4|SMK|SMA|Sarjana|Magister|Diploma|Bachelor|Master)\b",
    re.IGNORECASE,
)
INSTITUTION_RE = re.compile(
    r"(?:Universitas|Institut|Politeknik|Sekolah Tinggi|SMK|SMA|University|Institute)\s+[A-Za-z0-9\s]{2,55}",
    re.IGNORECASE,
)
MAJOR_RE = re.compile(
    r"(Teknik Informatika|Sistem Informasi|Ilmu Komputer|Teknologi Informasi|Teknik Komputer|Rekayasa Perangkat Lunak|Sains Data|Manajemen|Akuntansi|Desain Komunikasi Visual)",
    re.IGNORECASE,
)


class ProfileSkillsOut(BaseModel):
    technical: list[str] = Field(default_factory=list)
    soft: list[str] = Field(default_factory=list)
    tools: list[str] = Field(default_factory=list)


class ProfileEducationItem(BaseModel):
    institution: str
    degree: str
    field: str
    graduationYear: str
    gpa: Optional[str] = None
    coursework: Optional[str] = None


class ProfileExperienceItem(BaseModel):
    title: str
    organization: str
    period: str
    description: str


class ProfilePortfolioItem(BaseModel):
    name: str
    description: str
    link: Optional[str] = None


class ExtractedProfile(BaseModel):
    fullName: str
    headline: str = "Kandidat Profesional Muda"
    contactEmail: Optional[str] = None
    contactPhone: Optional[str] = None
    city: Optional[str] = None
    summary: str = ""
    skills: ProfileSkillsOut = Field(default_factory=ProfileSkillsOut)
    languages: list[str] = Field(default_factory=list)
    experiences: list[ProfileExperienceItem] = Field(default_factory=list)
    education: list[ProfileEducationItem] = Field(default_factory=list)
    portfolioProjects: Optional[list[ProfilePortfolioItem]] = None


def extract_structured_profile(sanitized_text: str) -> ExtractedProfile:
    lines = [ln.strip() for ln in sanitized_text.splitlines() if ln.strip()]

    email_match = EMAIL_RE.search(sanitized_text)
    contact_email = email_match.group(0) if email_match else None
    phone_match = PHONE_RE.search(sanitized_text)
    contact_phone = phone_match.group(0).strip() if phone_match else None
    url_match = URL_RE.search(sanitized_text)
    raw_url = url_match.group(0).rstrip(".") if url_match else None
    if raw_url and not raw_url.lower().startswith("http"):
        raw_url = f"https://{raw_url}"
    gpa_match = GPA_RE.search(sanitized_text)
    detected_gpa = gpa_match.group(1).strip() if gpa_match else None

    seen_langs: list[str] = []
    for lm in LANGUAGE_RE.finditer(sanitized_text):
        lang_val = lm.group(1).strip()
        if not any(existing.lower() == lang_val.lower() for existing in seen_langs):
            seen_langs.append(lang_val)

    heading_stop = {
        "pendidikan",
        "riwayat pendidikan",
        "education",
        "pengalaman",
        "pengalaman kerja",
        "riwayat pekerjaan",
        "experience",
        "work experience",
        "keahlian",
        "keterampilan",
        "kemampuan",
        "skills",
        "ringkasan",
        "ringkasan profil",
        "profil",
    }

    full_name = "Kandidat Terdaftar"
    for ln in lines[:5]:
        clean = re.sub(r"^[•\-\*]\s*", "", ln).strip()
        if (
            2 <= len(clean) <= 60
            and "@" not in clean
            and not re.search(r"\d{4,}", clean)
            and clean.lower().rstrip(":") not in heading_stop
        ):
            full_name = clean
            break

    detected_canons = sorted(extract_skills(sanitized_text))
    technical: list[str] = []
    soft: list[str] = []
    tools: list[str] = []

    for canon in detected_canons:
        lbl = label_for(canon)
        if canon in SOFT_SKILL_CANONS:
            soft.append(lbl)
        elif canon in TOOL_SKILL_CANONS:
            tools.append(lbl)
        else:
            technical.append(lbl)

    headline = (
        f"Spesialis {' & '.join(technical[:2])}"
        if technical
        else "Kandidat Profesional Muda"
    )

    summary_candidates = [
        ln
        for ln in lines
        if 55 <= len(ln) <= 350
        and not ln.startswith(("•", "-", "*"))
        and "@" not in ln
    ]
    summary = (
        summary_candidates[0]
        if summary_candidates
        else "Kandidat dengan kesiapan dokumen berbasis teks digital yang terstruktur untuk evaluasi ATS."
    )

    # Ekstraksi Pendidikan
    education: list[ProfileEducationItem] = []
    major_match = MAJOR_RE.search(sanitized_text)
    detected_major = major_match.group(0).title() if major_match else "Teknik Informatika"

    for ln in lines:
        inst_m = INSTITUTION_RE.search(ln)
        deg_m = DEGREE_RE.search(ln)
        if inst_m:
            year_m = YEAR_RE.search(ln)
            inst_clean = inst_m.group(0).split(".")[0].strip()
            education.append(
                ProfileEducationItem(
                    institution=inst_clean,
                    degree="Sarjana (S1)" if not deg_m else deg_m.group(0).upper(),
                    field=detected_major,
                    graduationYear=year_m.group(0) if year_m else "2026",
                    gpa=detected_gpa,
                )
            )
            break

    if not education:
        education.append(
            ProfileEducationItem(
                institution="Perguruan Tinggi",
                degree="Sarjana (S1)",
                field=detected_major,
                graduationYear="2026",
                gpa=detected_gpa,
            )
        )

    # Ekstraksi Pengalaman (abaikan baris yang sebenarnya daftar kategori skill)
    experiences: list[ProfileExperienceItem] = []
    skill_line_prefix = re.compile(
        r"^(?:bahasa\s*&?\s*framework|backend\s*&?\s*database|desain\s*&?\s*ui/?ux|keahlian\s*teknis|soft\s*skills|tools\s*/?\s*software)\s*:",
        re.IGNORECASE,
    )
    bullet_lines = [
        re.sub(r"^\s*(?:[•\-\*▪◦‣–—]|\d+[.)])\s*", "", ln).strip()
        for ln in lines
        if re.match(r"^\s*(?:[•\-\*▪◦‣–—]|\d+[.)])\s+", ln)
    ]
    exp_bullets = [b for b in bullet_lines if not skill_line_prefix.match(b)]

    if exp_bullets:
        grouped = ". ".join(exp_bullets[:3])
        year_m = YEAR_RE.search(grouped)
        experiences.append(
            ProfileExperienceItem(
                title=headline,
                organization="Pengembangan Produk & Proyek Teknologi",
                period=f"{year_m.group(0)} – Sekarang" if year_m else "2024 – Sekarang",
                description=grouped[:420],
            )
        )
    elif summary_candidates:
        experiences.append(
            ProfileExperienceItem(
                title=headline,
                organization="Pengembangan Proyek & Kolaborasi",
                period="2024 – Sekarang",
                description=summary_candidates[-1][:320],
            )
        )

    portfolio_projects = (
        [
            ProfilePortfolioItem(
                name="Portofolio Utama",
                description="Tautan portofolio yang tercantum di CV",
                link=raw_url,
            )
        ]
        if raw_url
        else None
    )

    return ExtractedProfile(
        fullName=full_name,
        headline=headline,
        contactEmail=contact_email,
        contactPhone=contact_phone,
        summary=summary,
        skills=ProfileSkillsOut(
            technical=technical,
            soft=soft,
            tools=tools,
        ),
        languages=seen_langs,
        experiences=experiences,
        education=education,
        portfolioProjects=portfolio_projects,
    )
