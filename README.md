# PASBANA — Evaluasi CV ATS & Pencocokan Karir Berbasis AI

**PASBANA** adalah platform web untuk mengevaluasi kualitas CV (berbasis standar ATS 5 dimensi), menyusun CV dari nol melalui kuesioner terstruktur hingga ekspor PDF format **Harvard ATS (A4)**, berkonsultasi melalui **chatbot AI**, serta mencocokkan profil kandidat dengan lowongan kerja secara transparan.

* **Demo Frontend (Vercel):** [https://pasbana.dann.studio](https://pasbana.dann.studio)
* **Spesifikasi Teknis:** [`docs/spesifikasi_teknis_pasbana.docx`](docs/spesifikasi_teknis_pasbana.docx)

---

## Tim Pengembang
* **Wira Fikri Ramadanu (23343023)** — Frontend Lead / Project Manager (`frontend/`)
* **Muhammad Gilang Ramadhan (23346013)** — Backend AI Lead (`backend-ai/`)
* **Florensius Panca Gati (23343006)** — Backend API Lead (`backend-api/`)
* **Dosen Pengampu:** Dr. Geovanne Farell, S.Pd., M.Pd.T. (Technopreneurship / Kelas 202613430013 / Semester 7)

---

## Arsitektur Singkat
Repositori ini terdiri atas 3 layanan utama:
1. **`frontend/`** — Aplikasi web Next.js 14 (`React 18`, `TypeScript`, `Tailwind CSS`, `Lucide React`) dengan **Route Guard Redirect** untuk 3 role (`jobseeker`, `employer`, `admin`).
2. **`backend-api/`** — REST API Express.js (`Node.js`, `TypeScript`, **Prisma ORM 6.19**, JWT + RBAC, `bcryptjs`, `helmet`, `express-rate-limit`, `multer`) yang terhubung ke **Supabase PostgreSQL (`pgvector` + RLS aktif pada 12 tabel)** dengan fallback otomatis ke `local-json-vault` (`backend-api/data/db.json`), dukungan *pre-signed URL* Storage (`storageService.ts`), bookmark `/api/saved-jobs`, dan moderasi anti-loker palsu.
3. **`backend-ai/`** — Layanan AI FastAPI (`Python 3.11 / 3.12`, `pdfplumber`, `python-docx`, `google-genai`) untuk ekstraksi CV, deteksi PDF hasil scan, penilaian ATS 5 dimensi, sanitasi PII (UU PDP), chatbot konsultasi CV, embedding 1536-dimensi, dan pencocokan dua tahap (*Stage 2*).

---

## Instalasi dan Reproduksi Demo Lokal

### 1. Prasyarat
* **Node.js** `>= 22.12.0 < 23` (dibutuhkan oleh Sentry SDK) dan `npm`
* **Python** `3.11` atau `3.12` (terverifikasi pada `3.11.9`; target produksi `3.12.7`)
* **PostgreSQL + ekstensi `pgvector`** *(opsional untuk lokal — jika belum terhubung, `backend-api` otomatis memakai `local-json-vault` di `backend-api/data/db.json`)*
* **Google Gemini API Key** (`GEMINI_API_KEY`) & koneksi internet

### 2. Clone Repositori
```bash
git clone https://github.com/DanuZen/Technopreuneur-.git
cd Technopreuneur-
```

### 3. Pasang Dependensi
**a. Backend AI (`backend-ai/`):**
```bash
cd backend-ai
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt
cd ..
```

**b. Backend API (`backend-api/`):**
```bash
cd backend-api
npm install   # otomatis menjalankan postinstall: prisma generate
cd ..
```

**c. Frontend (`frontend/`):**
```bash
cd frontend
npm install
cd ..
```

### 4. Konfigurasi Environment (`.env`)
Salin masing-masing berkas contoh tanpa membagikan API key atau secret ke repositori:
* **`backend-ai/.env`** (dari `backend-ai/.env.example`):
  Isi `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-2.5-flash`, `INTERNAL_TOKEN` (token acak internal), dan `LLM_ALLOW_MOCK=false`.
* **`backend-api/.env`** (dari `backend-api/.env.example`):
  Isi `PORT=5000`, `DATABASE_URL` (PostgreSQL Supabase), `JWT_SECRET`, `SUPABASE_URL`, `SUPABASE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `STORAGE_BUCKET=careermatch-cv-vault`, `AI_SERVICE_URL=http://127.0.0.1:8000`, dan `AI_INTERNAL_TOKEN` (**harus sama** dengan `INTERNAL_TOKEN` di `backend-ai/.env`).
* **`frontend/.env.local`** (dari `frontend/.env.example`):
  Pastikan `NEXT_PUBLIC_API_URL=http://localhost:5000/api` dan `BACKEND_API_URL=http://localhost:5000/api`.

### 5. Inisialisasi Database / Data Contoh
* **Mode Supabase PostgreSQL (`PrismaClient` + RLS):** Jalankan `npx prisma migrate deploy` di `backend-api/` (memastikan skema 12 tabel + RLS sinkron). Saat `backend-api` dijalankan, `initDataStore()` otomatis melakukan *seeding* awal bila database masih kosong.
* **Mode offline (`local-json-vault`):** Jika `DATABASE_URL` tidak terjangkau, `backend-api` otomatis beralih ke `backend-api/data/db.json`.

### 6. Menjalankan Seluruh Layanan
Buka 3 terminal terpisah:

```bash
# Terminal 1 — Backend AI (port 8000)
cd backend-ai
.venv\Scripts\uvicorn app.main:app --reload --port 8000
```

```bash
# Terminal 2 — Backend API (port 5000)
cd backend-api
npm run dev
```

```bash
# Terminal 3 — Frontend Web (port 3000)
cd frontend
npm run dev
```

Buka aplikasi lokal di **[http://localhost:3000](http://localhost:3000)** (atau cek `/health` pada port `5000` dan `8000`).

### 7. Akun Demo Seed
* **Jobseeker:** `wira@student.unp.ac.id`
* **Employer:** `hr@nusantara.co.id`
* **Admin:** `admin@pasbana.ai`
*(Untuk kredensial/password demo saat pameran, hubungi tim pengembang atau lihat konfigurasi seed lokal pada `backend-api/src/store/dataStore.ts`.)*

---

## Pengujian Layanan AI (`backend-ai`)
```bash
cd backend-ai
.venv\Scripts\python -m pytest tests -q
.venv\Scripts\python scripts/benchmark_golden.py
```

---

## Pemulihan Masalah Umum
* **API key Gemini atau `INTERNAL_TOKEN` tidak terbaca:** pastikan `.env` di `backend-ai/` dan `backend-api/` sudah terisi dan nilai `AI_INTERNAL_TOKEN` identik dengan `INTERNAL_TOKEN`.
* **Port `3000`/`5000`/`8000` bentrok:** pastikan tidak ada proses lain yang memakai port tersebut sebelum menjalankan ulang layanan.
* **PostgreSQL belum aktif:** `backend-api` otomatis beralih ke mode `local-json-vault` (`backend-api/data/db.json`) agar demo tetap berjalan.
