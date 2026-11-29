# CareerMatch AI — Layanan AI

Layanan AI untuk CareerMatch AI. Hanya dipanggil oleh backend API, tidak pernah langsung dari browser.

## Fitur

- Ekstraksi teks CV (PDF berbasis teks dan DOCX), termasuk deteksi scan dan dua kolom
- Penilaian ATS 0–100 dengan lima dimensi, deterministik
- Lima dimensi publik dengan label dari server
- Sanitasi data demografis sebelum teks dikirim ke LLM
- Saran perbaikan dari Gemini, dengan filter kutipan dan fallback berbasis aturan
- Embedding CV 1536 dimensi, dinormalisasi, opsional
- Pencocokan lokal dengan alasan yang dikutip dari CV
- Chatbot berbasis aturan tanpa LLM, dengan pemeriksaan injeksi
- Normalizer lowongan (tanpa pemanggilan API sumber)

Dokumentasi kontrak: [`docs/handover.md`](docs/handover.md) dan [`docs/contract/examples/`](docs/contract/examples/).

## Prasyarat

- Python 3.12
- Key Gemini (untuk saran dan embedding)
- Token internal (`INTERNAL_TOKEN`), diberikan lewat kanal aman

## Instalasi

```bash
python3 -m venv .venv
source .venv/bin/activate          # Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
pip install -r requirements-dev.txt   # hanya untuk pengujian
```

Jangan pasang paket langsung ke Python sistem. Ubuntu akan menolak dengan `externally-managed-environment`. Selalu aktifkan venv dulu.

## Konfigurasi

Buat berkas `.env` di root proyek dari `.env.example`:

```
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash-lite
INTERNAL_TOKEN=
LLM_ALLOW_MOCK=false
```

- `LLM_ALLOW_MOCK=false` adalah default untuk pengujian. Ubah ke `true` hanya saat demo, jika Gemini diperkirakan bermasalah. Saat aktif, saran dari aturan diberi label `advice_source: rules`.
- Jangan commit `.env`. Berkas ini sudah diabaikan oleh `.gitignore`.

Buat token acak untuk pengembangan lokal:

```bash
python3 -c "import secrets; print(secrets.token_urlsafe(32))"
```

## Menjalankan

```bash
uvicorn app.main:app --reload --port 8000
```

Entry point layanan adalah `app/main.py`. Berkas `main.py` di root bukan bagian dari layanan ini.

Dokumentasi interaktif: http://127.0.0.1:8000/docs

Cek hidup (publik, tanpa token):

```bash
curl http://127.0.0.1:8000/health
```

## Endpoint internal

Semua endpoint di bawah `/internal/v1/` wajib header `X-Internal-Token`.

| Endpoint | Fungsi | Kuota Gemini |
|---|---|---|
| `POST /internal/v1/cv/analyze` | ATS, dimensi publik, saran, embedding, teks tersanitasi | Ya |
| `POST /internal/v1/match/stage2` | Skor kecocokan dan alasan | Tidak |
| `POST /internal/v1/chat` | Jawaban dari hasil evaluasi | Tidak |
| `POST /internal/v1/cv/ats-check` | Hanya ATS (pengujian) | Tidak |
| `POST /internal/v1/cv/advice` | ATS dan saran (pengujian) | Ya |

Contoh pencocokan (tidak memakai kuota):

```bash
curl -s -X POST http://127.0.0.1:8000/internal/v1/match/stage2 \
  -H "X-Internal-Token: $INTERNAL_TOKEN" \
  -H "Content-Type: application/json" \
  -d @docs/contract/examples/stage2_request.json
```

Untuk detail request, respons, dan kode error, lihat `docs/handover.md`.

## Tes

```bash
pytest -v
```

Semua tes berjalan tanpa memanggil Gemini. Tes yang menyentuh provider memakai pengganti, dan token uji disuntikkan lewat fixture. Tes tidak membutuhkan `.env`.

## Struktur

```
app/
├── api/          # route HTTP dan autentikasi token
├── chat/         # chatbot berbasis aturan dan kamus pesan tetap
├── contract/     # skema respons, dimensi publik, verifikasi kutipan
├── embedding/    # embedding Gemini, dinormalisasi
├── ingestion/    # ekstraksi PDF dan DOCX
├── jobs/         # normalizer lowongan
├── llm/          # provider Gemini, fallback, mock
├── matching/     # kamus skill, skor, alasan
├── resources/    # skills.yaml dan skill_labels.yaml
├── ats/          # penilaian ATS
├── advice/       # saran dan prompt
├── sanitization/ # sanitasi demografis
└── main.py       # entry point layanan
docs/
├── handover.md
└── contract/examples/
tests/
```

## Batasan yang diketahui

- Skor pencocokan bergantung pada kamus skill. Skill yang tidak ada di `skills.yaml` tidak terdeteksi.
- PDF scan ditolak. Text box di DOCX belum terbaca.
- Sanitasi hanya menghapus baris berlabel, misalnya "Tanggal Lahir: ...". Kalimat bebas belum disaring.
- `sanitized_text` masih memuat nama, email, dan telepon. Jangan disimpan atau dicatat di log.
- Chatbot berbasis aturan dan hanya menjawab kategori yang sudah didefinisikan.
- Sumber lowongan belum ditentukan. Data lowongan dikirim oleh backend API.

## Kontribusi

1. Buat branch dari `main`: `git checkout -b feature/nama-fitur`
2. Jalankan `pytest -v` dan pastikan semua lulus
3. Ajukan pull request ke `main`
4. Jangan commit `.env`, token, atau data CV asli

## Lisensi

Belum ditentukan. Tanyakan ke tim sebelum digunakan di luar tim.