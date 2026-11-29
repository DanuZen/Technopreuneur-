"""Generator dataset uji anonim (40 CV, 120 loker, 20 Golden Dataset) untuk backend-ai."""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

DATASETS_DIR = ROOT / "tests" / "datasets"
CV_SAMPLES_DIR = ROOT / "tests" / "cv_samples_generated"


# 20 template peran dasar x 2 variasi kualitas/bahasa/layout = 40 CV anonim
ROLE_ARCHETYPES = [
    {
        "track": "backend_python",
        "lang": "id",
        "quality": "high",
        "summary": "Backend engineer dengan pengalaman 3 tahun merancang API berkinerja tinggi.",
        "experiences": [
            "Membangun 12 endpoint REST API transaksi menggunakan Python dan FastAPI",
            "Mengoptimalkan query PostgreSQL sehingga latensi turun sebesar 42%",
            "Mengimplementasikan caching Redis dan container Docker di lingkungan Linux",
        ],
        "education": "S1 Teknik Informatika, Universitas Contoh (2018 - 2022)",
        "skills_text": "Python, FastAPI, PostgreSQL, Redis, Docker, Git, Linux, REST API",
        "expected_skills": ["python", "fastapi", "postgresql", "redis", "docker", "git", "linux", "rest_api"],
        "best_track": "backend_python",
        "worst_track": "nursing",
    },
    {
        "track": "backend_node",
        "lang": "en",
        "quality": "high",
        "summary": "Node.js backend developer specializing in scalable microservices and SQL databases.",
        "experiences": [
            "Developed 8 REST API services using Node.js, Express.js, and TypeScript",
            "Managed PostgreSQL and Prisma ORM schemas serving 40000 monthly requests",
            "Automated unit testing with Jest and GitHub CI pipelines cutting bugs by 35%",
        ],
        "education": "B.Sc. in Computer Science, Example University (2019 - 2023)",
        "skills_text": "Node.js, Express.js, TypeScript, JavaScript, PostgreSQL, Prisma, Jest, Git, GitHub, REST API",
        "expected_skills": ["nodejs", "express", "typescript", "javascript", "postgresql", "prisma", "jest", "git", "github", "rest_api"],
        "best_track": "backend_node",
        "worst_track": "accounting",
    },
    {
        "track": "frontend_react",
        "lang": "id",
        "quality": "high",
        "summary": "Frontend developer fokus pada antarmuka web modern dan performa aksesibilitas.",
        "experiences": [
            "Mengembangkan 10 halaman aplikasi web interaktif memakai React, Next.js, dan TypeScript",
            "Menerapkan sistem desain Tailwind CSS yang mempercepat iterasi UI hingga 40%",
            "Menjalankan pengujian end-to-end Cypress dan kolaborasi desain via Figma",
        ],
        "education": "S1 Sistem Informasi, Institut Contoh (2019 - 2023)",
        "skills_text": "React, Next.js, TypeScript, JavaScript, Tailwind CSS, HTML/CSS, Figma, Cypress, Git",
        "expected_skills": ["react", "nextjs", "typescript", "javascript", "tailwind", "html_css", "figma", "cypress", "git"],
        "best_track": "frontend_react",
        "worst_track": "nursing",
    },
    {
        "track": "data_analyst",
        "lang": "id",
        "quality": "high",
        "summary": "Analis data berpengalaman dalam pemodelan SQL dan pelaporan KPI bisnis.",
        "experiences": [
            "Menganalisis 2 juta baris transaksi menggunakan SQL dan Python Pandas",
            "Menyusun dasbor Excel dan laporan mingguan yang meningkatkan retensi sebesar 18%",
            "Mengembangkan pipeline analisis data otomatis untuk tim keuangan",
        ],
        "education": "S1 Statistika, Universitas Contoh (2018 - 2022)",
        "skills_text": "Python, SQL, Pandas, Data Analysis, Excel, PowerPoint, Komunikasi",
        "expected_skills": ["python", "sql", "pandas", "data_analysis", "excel", "powerpoint", "komunikasi"],
        "best_track": "data_analyst",
        "worst_track": "ui_ux",
    },
    {
        "track": "ml_ai",
        "lang": "en",
        "quality": "high",
        "summary": "Machine learning engineer focused on NLP pipelines and reproducible model tracking.",
        "experiences": [
            "Built 4 machine learning classification pipelines with Python and Pandas",
            "Tracked 60 model experiments using MLflow improving F1 score by 14%",
            "Deployed FastAPI inference containers with Docker on AWS",
        ],
        "education": "M.Sc. Data Science, Example Institute (2020 - 2022)",
        "skills_text": "Python, Machine Learning, MLflow, Pandas, FastAPI, Docker, AWS, SQL, Git",
        "expected_skills": ["python", "machine_learning", "mlflow", "pandas", "fastapi", "docker", "aws", "sql", "git"],
        "best_track": "ml_ai",
        "worst_track": "nursing",
    },
    {
        "track": "ui_ux",
        "lang": "id",
        "quality": "high",
        "summary": "Desainer UI/UX yang merancang alur produk digital berbasis riset pengguna.",
        "experiences": [
            "Merancang wireframe dan prototipe interaktif 15 fitur mobile di Figma",
            "Meningkatkan tingkat konversi onboarding sebesar 27% melalui uji usability",
            "Mengkoordinasikan handoff sistem desain bersama tim Frontend menggunakan HTML/CSS dan Canva",
        ],
        "education": "S1 Desain Komunikasi Visual, Universitas Contoh (2019 - 2023)",
        "skills_text": "Figma, UI/UX, Canva, HTML/CSS, Komunikasi, Scrum",
        "expected_skills": ["figma", "ui_ux", "canva", "html_css", "komunikasi", "scrum"],
        "best_track": "ui_ux",
        "worst_track": "backend_python",
    },
    {
        "track": "digital_marketing",
        "lang": "id",
        "quality": "high",
        "summary": "Spesialis pemasaran digital berpengalaman mengelola kampanye SEO dan konten.",
        "experiences": [
            "Meningkatkan trafik organik website sebesar 65% melalui optimasi SEO dalam 6 bulan",
            "Mengelola 40 konten copywriting bulanan serta kampanye digital marketing multi-kanal",
            "Menyusun laporan performa pemasaran memakai Excel dan Canva",
        ],
        "education": "S1 Ilmu Komunikasi, Universitas Contoh (2019 - 2023)",
        "skills_text": "Digital Marketing, Pemasaran, SEO, Copywriting, Canva, Excel, Komunikasi",
        "expected_skills": ["digital_marketing", "pemasaran", "seo", "copywriting", "canva", "excel", "komunikasi"],
        "best_track": "digital_marketing",
        "worst_track": "devops",
    },
    {
        "track": "accounting",
        "lang": "id",
        "quality": "high",
        "summary": "Akuntan dengan pengalaman rekonsiliasi keuangan, perpajakan, dan audit internal.",
        "experiences": [
            "Menyusun laporan akuntansi bulanan untuk 5 entitas anak perusahaan",
            "Menurunkan temuan selisih pajak dan audit sebesar 50% menggunakan Excel",
            "Mengelola pelaporan keuangan tahunan sesuai standar kepatuhan perpajakan",
        ],
        "education": "S1 Akuntansi, Universitas Contoh (2018 - 2022)",
        "skills_text": "Akuntansi, Keuangan, Perpajakan, Audit, Excel, Microsoft Office",
        "expected_skills": ["akuntansi", "keuangan", "perpajakan", "audit", "excel", "microsoft_office"],
        "best_track": "accounting",
        "worst_track": "mobile_flutter",
    },
    {
        "track": "mobile_flutter",
        "lang": "id",
        "quality": "high",
        "summary": "Mobile developer dengan fokus pada aplikasi lintas platform Flutter dan Firebase.",
        "experiences": [
            "Mengembangkan 3 aplikasi Android dan iOS menggunakan Flutter dan Dart",
            "Mengintegrasikan Firebase authentication dan REST API dengan crash rate di bawah 1%",
            "Mengelola rilis berkala via Git dan kolaborasi sprint Scrum",
        ],
        "education": "S1 Teknik Informatika, Politeknik Contoh (2019 - 2023)",
        "skills_text": "Flutter, Kotlin, Firebase, REST API, Git, Scrum",
        "expected_skills": ["flutter", "kotlin", "firebase", "rest_api", "git", "scrum"],
        "best_track": "mobile_flutter",
        "worst_track": "accounting",
    },
    {
        "track": "devops",
        "lang": "en",
        "quality": "high",
        "summary": "DevOps and cloud engineer focused on Kubernetes orchestration and CI/CD reliability.",
        "experiences": [
            "Maintained 14 Kubernetes and Docker production clusters on AWS and Linux",
            "Reduced deployment rollback incidents by 45% through GitHub automation",
            "Configured PostgreSQL and Redis backups with automated monitoring",
        ],
        "education": "B.Eng. Informatics, Example Polytechnic (2018 - 2022)",
        "skills_text": "Docker, Kubernetes, AWS, Linux, Git, GitHub, Python, PostgreSQL, Redis",
        "expected_skills": ["docker", "kubernetes", "aws", "linux", "git", "github", "python", "postgresql", "redis"],
        "best_track": "devops",
        "worst_track": "nursing",
    },
    {
        "track": "nursing",
        "lang": "id",
        "quality": "high",
        "summary": "Perawat terlatih dengan pengalaman 4 tahun dalam triase UGD dan perawatan pasien.",
        "experiences": [
            "Menangani rata-rata 25 pasien per shift di instalasi gawat darurat rumah sakit",
            "Melatih 6 perawat baru terkait prosedur keperawatan dan komunikasi keluarga pasien",
            "Menyusun catatan perawatan pasien harian dengan tingkat akurasi dokumentasi 98%",
        ],
        "education": "S1 Keperawatan & Profesi Ners, Universitas Contoh (2017 - 2022)",
        "skills_text": "Keperawatan, Perawatan Pasien, Komunikasi, Administrasi, Kepemimpinan",
        "expected_skills": ["keperawatan", "perawatan_pasien", "komunikasi", "administrasi", "kepemimpinan"],
        "best_track": "nursing",
        "worst_track": "devops",
    },
    {
        "track": "hr_recruitment",
        "lang": "id",
        "quality": "high",
        "summary": "Spesialis rekrutmen dan HR generalist dengan fokus seleksi talenta teknologi.",
        "experiences": [
            "Mengelola siklus rekrutmen end-to-end dan menutup 35 posisi dalam 1 tahun",
            "Meningkatkan efisiensi screening kandidat sebesar 30% dengan sistem pelacakan terstruktur",
            "Menyusun administrasi kepegawaian serta presentasi onboarding di PowerPoint",
        ],
        "education": "S1 Psikologi, Universitas Contoh (2018 - 2022)",
        "skills_text": "Rekrutmen, Komunikasi, Kepemimpinan, Administrasi, Microsoft Office, PowerPoint, Bahasa Inggris",
        "expected_skills": ["rekrutmen", "komunikasi", "kepemimpinan", "administrasi", "microsoft_office", "powerpoint", "bahasa_inggris"],
        "best_track": "hr_recruitment",
        "worst_track": "backend_python",
    },
    {
        "track": "product_pm",
        "lang": "en",
        "quality": "high",
        "summary": "Product and project manager bridging engineering, UI/UX, and business KPIs.",
        "experiences": [
            "Led 2 cross-functional Scrum squads delivering 6 major product milestones",
            "Analyzed SQL funnel metrics boosting feature adoption by 22%",
            "Facilitated stakeholder communication and sprint planning in Figma and PowerPoint",
        ],
        "education": "B.A. Business Management, Example University (2018 - 2022)",
        "skills_text": "Project Management, Scrum, Kepemimpinan, Komunikasi, SQL, Data Analysis, Figma, PowerPoint, Bahasa Inggris",
        "expected_skills": ["project_management", "scrum", "kepemimpinan", "komunikasi", "sql", "data_analysis", "figma", "powerpoint", "bahasa_inggris"],
        "best_track": "product_pm",
        "worst_track": "nursing",
    },
    {
        "track": "laravel_fullstack",
        "lang": "id",
        "quality": "high",
        "summary": "Pengembang web fullstack spesialis PHP Laravel, Vue.js, dan database MySQL.",
        "experiences": [
            "Membangun 6 modul portal manajemen gudang menggunakan PHP Laravel dan MySQL",
            "Mengembangkan antarmuka responsif memakai Vue.js, Tailwind CSS, dan JavaScript",
            "Mengintegrasikan REST API pembayaran dan deployment di server Linux",
        ],
        "education": "D4 Teknik Komputer, Politeknik Contoh (2019 - 2023)",
        "skills_text": "PHP, Laravel, Vue, JavaScript, Tailwind CSS, MySQL, REST API, Linux, Git",
        "expected_skills": ["php", "laravel", "vue", "javascript", "tailwind", "mysql", "rest_api", "linux", "git"],
        "best_track": "laravel_fullstack",
        "worst_track": "nursing",
    },
    {
        "track": "sales_cs",
        "lang": "id",
        "quality": "medium",
        "summary": "Eksekutif penjualan B2B dan layanan pelanggan.",
        "experiences": [
            "Menghubungi prospek segmen UKM secara berkala",
            "Menangani tiket layanan pelanggan harian bersama tim",
            "Menyusun proposal penawaran di Microsoft Office dan PowerPoint",
        ],
        "education": "S1 Manajemen, Universitas Contoh (2019 - 2023)",
        "skills_text": "Penjualan, Layanan Pelanggan, Komunikasi, Microsoft Office, PowerPoint, Excel",
        "expected_skills": ["penjualan", "layanan_pelanggan", "komunikasi", "microsoft_office", "powerpoint", "excel"],
        "best_track": "sales_cs",
        "worst_track": "ml_ai",
    },
    {
        "track": "java_golang",
        "lang": "en",
        "quality": "medium",
        "summary": "Software engineer experienced in Java, Golang, MongoDB, and GraphQL services.",
        "experiences": [
            "Built GraphQL backend gateways using Golang and MongoDB",
            "Refactored legacy Java modules for internal tools",
        ],
        "education": "B.Sc. Software Engineering, Example University (2019 - 2023)",
        "skills_text": "Java, Golang, GraphQL, MongoDB, Docker, Git, SQL",
        "expected_skills": ["java", "golang", "graphql", "mongodb", "docker", "git", "sql"],
        "best_track": "java_golang",
        "worst_track": "digital_marketing",
    },
    {
        "track": "dotnet_supabase",
        "lang": "en",
        "quality": "medium",
        "summary": "Application developer proficient in C#, Swift, and modern cloud backends.",
        "experiences": [
            "Maintained internal enterprise services using C# and SQL Server",
            "Built mobile companion prototypes with Swift and Supabase",
        ],
        "education": "B.Sc. Information Systems, Example University (2019 - 2023)",
        "skills_text": "C#, Swift, Supabase, SQL, Git, REST API",
        "expected_skills": ["c#", "swift", "supabase", "sql", "git", "rest_api"],
        "best_track": "dotnet_supabase",
        "worst_track": "accounting",
    },
    {
        "track": "office_admin",
        "lang": "id",
        "quality": "medium",
        "summary": "Staf administrasi perkantoran yang rapi dalam pengarsipan dan korespondensi.",
        "experiences": [
            "Mengelola arsip surat masuk dan keluar untuk 4 divisi operasional",
            "Membantu rekapitulasi absensi dan kas kecil di Excel serta Microsoft Office",
        ],
        "education": "D3 Administrasi Bisnis, Akademi Contoh (2020 - 2023)",
        "skills_text": "Administrasi, Microsoft Office, Excel, PowerPoint, Komunikasi",
        "expected_skills": ["administrasi", "microsoft_office", "excel", "powerpoint", "komunikasi"],
        "best_track": "office_admin",
        "worst_track": "ml_ai",
    },
    {
        "track": "django_flask",
        "lang": "en",
        "quality": "low",
        "summary": "Junior developer learning web backends.",
        "experiences": [
            "Assisted team with Django templates and Flask endpoints",
        ],
        "education": "",
        "skills_text": "Python, Django, Flask, HTML/CSS",
        "expected_skills": ["python", "django", "flask", "html_css"],
        "best_track": "django_flask",
        "worst_track": "nursing",
    },
    {
        "track": "fresh_grad_weak",
        "lang": "id",
        "quality": "low",
        "summary": "Lulusan baru yang mencari pekerjaan pertama.",
        "experiences": [
            "Mengikuti kegiatan organisasi kampus",
        ],
        "education": "S1 Manajemen, Universitas Contoh",
        "skills_text": "Microsoft Office, Komunikasi",
        "expected_skills": ["microsoft_office", "komunikasi"],
        "best_track": "office_admin",
        "worst_track": "devops",
    },
]

LAYOUTS = ["docx_ats", "pdf_1col", "docx_table", "pdf_2col", "docx_header"]


def _build_cv_corpus() -> list[dict]:
    corpus: list[dict] = []
    idx = 1
    # 20 Golden base CVs (index 1..20) + 20 extra regression CVs (index 21..40)
    for variant in range(2):
        for arch in ROLE_ARCHETYPES:
            layout = LAYOUTS[(idx - 1) % len(LAYOUTS)]
            is_en = arch["lang"] == "en"
            cv = {
                "id": f"CV-{idx:02d}",
                "candidate_code": f"Kandidat Anonim #{idx:02d}",
                "contact": f"kandidat{idx:02d}@example.com | 0812-0000-{idx:04d} | Indonesia",
                "track": arch["track"],
                "language": arch["lang"],
                "layout": layout,
                "quality_tier": arch["quality"],
                "summary_heading": "Summary" if is_en else "Ringkasan",
                "experience_heading": "Experience" if is_en else "Pengalaman Kerja",
                "education_heading": "Education" if is_en else "Pendidikan",
                "skills_heading": "Skills" if is_en else "Keterampilan",
                "summary": arch["summary"] if variant == 0 else f"{arch['summary']} (Varian Uji {idx})",
                "experiences": list(arch["experiences"]),
                "education": arch["education"],
                "skills_text": arch["skills_text"],
                "expected_skills": list(arch["expected_skills"]),
                "best_track": arch["best_track"],
                "worst_track": arch["worst_track"],
            }
            corpus.append(cv)
            idx += 1
    return corpus


def _build_jobs_corpus() -> list[dict]:
    jobs: list[dict] = []
    cities = ["Jakarta", "Bandung", "Surabaya", "Yogyakarta", "Semarang", "Remote Indonesia"]
    sources = ["jooble", "jooble", "arbeitnow", "internal"]  # 50% jooble (60), 25% arbeitnow (30), 25% internal (30)

    # 20 tracks * 6 jobs = 120 jobs
    job_idx = 1
    for rep in range(6):
        for arch in ROLE_ARCHETYPES:
            src = sources[(job_idx - 1) % len(sources)]
            city = cities[(job_idx - 1) % len(cities)]
            is_remote = "Remote" in city or (rep % 3 == 0)
            req_skills = list(arch["expected_skills"][:5])
            title_map = {
                "backend_python": "Backend Engineer (Python/FastAPI)",
                "backend_node": "Backend Developer (Node.js/TypeScript)",
                "frontend_react": "Frontend Developer (React/Next.js)",
                "data_analyst": "Data Analyst (SQL & Python)",
                "ml_ai": "Machine Learning Engineer",
                "ui_ux": "UI/UX Product Designer",
                "digital_marketing": "Digital Marketing & SEO Specialist",
                "accounting": "Staff Akuntansi & Perpajakan",
                "mobile_flutter": "Flutter Mobile Developer",
                "devops": "DevOps / Cloud Infrastructure Engineer",
                "nursing": "Perawat UGD & Rawat Inap",
                "hr_recruitment": "HR Recruitment Specialist",
                "product_pm": "Product & Scrum Project Manager",
                "laravel_fullstack": "Fullstack Developer (Laravel/Vue)",
                "sales_cs": "B2B Sales & Customer Success",
                "java_golang": "Software Engineer (Java/Golang)",
                "dotnet_supabase": ".NET C# & Cloud Developer",
                "office_admin": "Staff Administrasi Perkantoran",
                "django_flask": "Junior Python Web Developer",
                "fresh_grad_weak": "Management Trainee Administrasi",
            }
            base_title = title_map[arch["track"]]
            skills_csv = ", ".join(req_skills)
            desc = (
                f"Lowongan {base_title} di {city}. "
                f"Kualifikasi utama mencakup pengalaman pada {skills_csv}. "
                f"Kandidat akan berkolaborasi lintas tim untuk target kuartalan #{rep + 1}."
            )
            jobs.append(
                {
                    "id": f"JOB-{job_idx:03d}",
                    "external_id": f"{src}-{arch['track']}-{job_idx:03d}",
                    "source": src,
                    "track": arch["track"],
                    "title": f"{base_title} #{rep + 1}",
                    "company": f"PT Mitra Karya {job_idx:03d}",
                    "location": city,
                    "remote": is_remote,
                    "description": desc,
                    "required_skills": req_skills,
                    "posted_at": "2026-11-28T09:00:00+00:00",
                }
            )
            job_idx += 1
    return jobs


def _build_golden_dataset(cvs: list[dict], jobs: list[dict]) -> list[dict]:
    jobs_by_track: dict[str, list[str]] = {}
    for job in jobs:
        jobs_by_track.setdefault(job["track"], []).append(job["id"])

    score_bounds = {
        "high": (65, 100),
        "medium": (50, 95),
        "low": (20, 75),
    }

    golden: list[dict] = []
    # 20 CV pertama sebagai Golden Dataset beranotasi manual
    for cv in cvs[:20]:
        tier = cv["quality_tier"]
        smin, smax = score_bounds[tier]
        golden.append(
            {
                "cv_id": cv["id"],
                "track": cv["track"],
                "language": cv["language"],
                "layout": cv["layout"],
                "expected_tier": tier,
                "expected_score_min": smin,
                "expected_score_max": smax,
                "expected_skills": cv["expected_skills"],
                "expected_best_job_ids": jobs_by_track[cv["best_track"]][:3],
                "expected_irrelevant_job_ids": jobs_by_track[cv["worst_track"]][:2],
                "annotator_notes": f"Golden benchmark {cv['id']} ({cv['track']}, layout={cv['layout']}, tier={tier})",
            }
        )
    return golden


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate test datasets & Golden Dataset for backend-ai")
    parser.add_argument(
        "--render-files",
        action="store_true",
        help="Juga render 40 file fisik .pdf / .docx ke tests/cv_samples_generated",
    )
    args = parser.parse_args()

    DATASETS_DIR.mkdir(parents=True, exist_ok=True)
    cvs = _build_cv_corpus()
    jobs = _build_jobs_corpus()
    golden = _build_golden_dataset(cvs, jobs)

    (DATASETS_DIR / "cv_corpus_40.json").write_text(
        json.dumps(cvs, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    (DATASETS_DIR / "jobs_corpus_120.json").write_text(
        json.dumps(jobs, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    (DATASETS_DIR / "golden_dataset_20.json").write_text(
        json.dumps(golden, indent=2, ensure_ascii=False), encoding="utf-8"
    )

    if args.render_files:
        from tests.datasets.cv_builder import render_cv_file

        for cv in cvs:
            render_cv_file(cv, CV_SAMPLES_DIR)

    print(
        json.dumps(
            {
                "cv_corpus_count": len(cvs),
                "jobs_corpus_count": len(jobs),
                "golden_dataset_count": len(golden),
                "rendered_physical_files": bool(args.render_files),
            },
            ensure_ascii=False,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
