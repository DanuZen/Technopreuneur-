# PASBANA — Layanan AI

> **Lead Pengembang:** Muhammad Gilang Ramadhan (NIM: 23346013)

Layanan AI untuk **PASBANA**. Hanya dipanggil oleh `backend-api` melalui header `X-Internal-Token`, tidak pernah langsung dari browser.

## Fitur

- Ekstraksi teks CV (PDF berbasis teks dan DOCX), termasuk deteksi PDF hasil scan dan dua kolom
- Penilaian ATS 0–100 dengan lima dimensi (`public_dimensions`), deterministik
- Sanitasi data demografis sebelum dikirim ke LLM
- Saran perbaikan CV dan konsultasi chatbot interaktif (`Gemini`) dengan *guard* injeksi/demografis
- Embedding CV & lowongan 1536 dimensi, dinormalisasi
- Pencocokan CV dengan lowongan dua tahap (*Stage 2*), lengkap dengan bukti kutipan dari CV & *custom keywords*
- Korpus uji **40 CV anonim + 120 sampel lowongan** dan benchmark **Golden Dataset (20 CV)**

Dokumentasi kontrak: [`docs/handover.md`](docs/handover.md) dan [`docs/contract/examples/`](docs/contract/examples/).

## Prasyarat

- Python 3.12
- Key Gemini (untuk saran dan embedding)
- Token internal (`INTERNAL_TOKEN`), diberikan lewat kanal aman

## Instalasi

```bash
python -m venv .venv
source .venv/bin/activate          # Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

## Konfigurasi

Buat berkas `.env` di root proyek dari `.env.example`:

```
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
INTERNAL_TOKEN=
LLM_ALLOW_MOCK=false
SENTRY_DSN=
SENTRY_ENVIRONMENT=development
```

Jangan commit `.env`. Berkas ini sudah diabaikan oleh `.gitignore`.
`SENTRY_DSN` bersifat opsional saat lokal; isi dengan DSN project Sentry backend AI untuk mengirim error dan tracing. Request body, query string, cookies, headers, dan local variables tidak dikirim. Pada Render, isi `SENTRY_DSN` lewat Environment dan biarkan `SENTRY_ENVIRONMENT=production`.

Buat token acak untuk pengembangan lokal:

```bash
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

## Menjalankan

```bash
uvicorn app.main:app --reload --port 8000
```

Dokumentasi interaktif: http://127.0.0.1:8000/docs

Cek hidup (publik, tanpa token):

```bash
curl http://127.0.0.1:8000/health
```

## Endpoint internal

Semua endpoint di bawah `/internal/v1/` wajib header `X-Internal-Token`.

| Endpoint | Fungsi | Kuota Gemini |
|---|---|---|
| `POST /internal/v1/cv/analyze` | ATS, saran, profil terstruktur, embedding, teks tersanitasi | Ya |
| `POST /internal/v1/cv/analyze-text` | Analisis teks kuesioner onboarding tanpa file CV | Ya |
| `POST /internal/v1/embed` | Batch embedding vektor 1536-dimensi | Ya |
| `POST /internal/v1/match/stage2` | Skor kecocokan, missing skills, dan bukti kutipan | Tidak |
| `POST /internal/v1/cv/chat` | Konsultasi chatbot AI berbasis konteks CV | Ya |
| `POST /internal/v1/jobs/sync` | Sinkronisasi lowongan eksternal *(opsional — belum diaktifkan pada MVP demo)* | Tidak |
| `POST /internal/v1/cv/ats-check` | Hanya ATS (pengujian) | Tidak |
| `POST /internal/v1/cv/advice` | ATS dan saran (pengujian) | Ya |

Contoh:

```bash
curl -s -X POST http://127.0.0.1:8000/internal/v1/match/stage2 \
  -H "X-Internal-Token: $INTERNAL_TOKEN" \
  -H "Content-Type: application/json" \
  -d @docs/contract/examples/stage2_request.json
```

Untuk detail request, respons, dan kode error, lihat `docs/handover.md`.

## Tes & Benchmark Golden Dataset

```bash
pytest -v
python scripts/benchmark_golden.py
python scripts/sync_jooble.py --dry-run
```

Seluruh **206 unit test** berjalan tanpa memanggil Gemini maupun Jooble live (menggunakan mock/stub terukur).

## Struktur

```
app/
├── api/          # route HTTP dan autentikasi token internal
├── contract/     # skema respons, public_dimensions, dan verifikasi kutipan
├── embedding/    # embedding Gemini, dinormalisasi
├── ingestion/    # ekstraksi PDF dan DOCX
├── jobs/         # klien live Jooble, normalizer Jooble/Arbeitnow, sinkronisasi
├── llm/          # provider Gemini, fallback, mock
├── matching/     # kamus 68 skill, skor, alasan
├── profile/      # ekstraktor profil terstruktur Harvard ATS
├── resources/    # skills.yaml, skill_labels.yaml, heading_aliases.yaml, keyword_synonyms.yaml
├── ats/          # penilaian ATS
├── advice/       # saran dan prompt
└── sanitization/ # sanitasi demografis UU PDP
docs/
├── handover.md
└── contract/examples/
scripts/          # generate_test_datasets.py, benchmark_golden.py, sync_jooble.py
tests/            # 206 unit test + datasets/ (40 CV, 120 loker, 20 Golden Dataset)
```

## Deployment Produksi

Tersedia [`Dockerfile`](Dockerfile), [`render.yaml`](render.yaml), dan [`Procfile`](Procfile) untuk deploy ke Render, Railway, atau Hugging Face Spaces (`uvicorn app.main:app --host 0.0.0.0 --port $PORT`). Pastikan `LLM_ALLOW_MOCK=false`, `INTERNAL_TOKEN`, dan `GEMINI_API_KEY` terisi di environment produksi.
