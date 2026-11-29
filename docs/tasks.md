# CareerMatch AI (Pasbana) - Implementation Tasks & Pembagian Tugas Tim

Dokumen ini memuat rincian daftar tugas (*work breakdown structure*), status progres aktual, roadmap peluncuran 6 minggu, checklist persiapan infrastruktur, dan pembagian tugas lanjutan per anggota tim:
- **Wira Fikri Ramadanu (NIM: 23343023)** - *Frontend Lead* (`frontend/`)
- **Muhammad Gilang Ramadhan (NIM: 23346013)** - *Backend Lead* (`backend-api/`)
- **Florensius Panca Gati (NIM: 23343006)** - *Backend AI Lead* (`backend-ai/`)

> **Status Integrasi Terkini (Update 29 Nov 2026):**
> Ketiga layanan utama (`frontend/` port `3000`, `backend-api/` port `5000`, dan `backend-ai/` port `8000`) telah terintegrasi penuh secara lokal (`local-json-vault` + Gemini API + **`196` unit test `pytest` lulus** + `0` error TypeScript), termasuk pembaruan **Harvard ATS CV Template**, penyeragaman popup (`ModalShell`), serta integrasi PR #2 (`public_dimensions`, *graceful embedding fallback*, dan guard injeksi/demografis chatbot).
>
> **Ringkasan Bagian yang Belum & Harus Dikerjakan:** lihat langsung bagian **[5. Daftar Tugas yang Belum & Harus Dikerjakan (Per Anggota Tim)](#5-daftar-tugas-yang-belum--harus-dikerjakan-per-anggota-tim)** di bawah.

---

## 1. Fase Riset Teknis (Technical Spikes & Feasibility)

Riset awal difokuskan secara eksklusif pada **riset teknis** untuk memvalidasi kelayakan arsitektur, pustaka, dan performa infrastruktur pada sisi **Backend AI** dan **Backend API**. Frontend tidak dibebani riset non-teknis dan dapat langsung fokus pada pengembangan antarmuka.

### 1.1 Riset Teknis Backend AI (Florensius Panca Gati)
- [x] **Benchmarking Model LLM Gratis (*Free Tier Feasibility*):**
  - Menguji latensi, kestabilan rate limit, mekanisme fallback model (`gemini-2.5-flash` / `gemini-2.0-flash`), dan kepatuhan skema JSON terstruktur (*Structured Outputs*) Google Gemini API.
  - Melakukan *prompt engineering spike* untuk ekstraksi 5 dimensi nilai CV, konsultasi chatbot interaktif, dan analisis teks kuesioner onboarding.
  - **[PIC: Florensius Panca Gati]**
- [x] **Eksplorasi Model Vektor & Embedding Teks:**
  - Evaluasi akurasi model embedding 1536-dimensi (`gemini-embedding-001`) untuk teks dwibahasa (Bahasa Indonesia & Inggris).
  - Pengujian skema jarak kemiripan kosinus (`cosineSimilarity` & kontrak `pgvector`).
  - **[PIC: Florensius Panca Gati]**
- [x] **Spike Parser Dokumen & Deteksi Scan Kosong:**
  - Uji performa pustaka `pdfplumber` dan `python-docx` terhadap berbagai tata letak CV (1 kolom, 2 kolom, tabel, serta *List Bullet* Microsoft Word).
  - Implementasi deteksi berkas gambar/scan tanpa layer teks digital (`is_scanned`) untuk mencegah pemrosesan sia-sia.
  - **[PIC: Florensius Panca Gati]**
- [x] **Eksplorasi Integrasi Jooble Publisher API:**
  - Merancang modul normalisasi payload Jooble (`normalize_jooble`) dan Arbeitnow ke skema standar `JobRecord`.
  - **[PIC: Florensius Panca Gati]** (Catatan: penarikan HTTP live menunggu `JOOBLE_API_KEY` produksi)

---

### 1.2 Riset Teknis Backend API (Muhammad Gilang Ramadhan)
- [x] **Eksplorasi Integrasi `pgvector` pada Node.js:**
  - Menyiapkan skema SQL 10 tabel dengan kolom `vector(1536)` di `backend-api/sql/schema.sql` serta driver `pg` dan fallback otomatis `local-json-vault` (`backend-api/data/db.json`).
  - **[PIC: Muhammad Gilang Ramadhan]**
- [x] **Arsitektur Pipeline Integrasi `backend-api` <-> `backend-ai`:**
  - Membangun orkestrasi layanan di `backend-api/src/services/aiService.ts` dengan timeout, fallback ATS-only, dan penggabungan skor Stage 1 (vektor kosinus) + Stage 2 (`MAX_CANDIDATES = 50`).
  - **[PIC: Muhammad Gilang Ramadhan]**
- [x] **Implementasi Sanitasi PII & Kepatuhan Teknis UU PDP:**
  - Integrasi sanitasi baris sensitif sebelum pemrosesan LLM, *blind screening* kode anonim pelamar di panel Company, serta endpoint hapus permanen CV (`DELETE /api/cvs/:id`).
  - **[PIC: Muhammad Gilang Ramadhan]**

---

## 2. Kebutuhan Fondasi & Persiapan Infrastruktur

### 2.1 Profil Tim & Area Tanggung Jawab Utama
| Anggota Tim | NIM | Peran Utama | Lingkup Tanggung Jawab & Direktori |
| :--- | :--- | :--- | :--- |
| **Wira Fikri Ramadanu** | 23343023 | **Frontend Lead** | Direktori `frontend/`: Next.js (TS), Tailwind CSS, UI/UX flow, upload CV, kuesioner tanpa CV, visualisasi skor & rekomendasi loker |
| **Muhammad Gilang Ramadhan** | 23346013 | **Backend Lead** | Direktori `backend-api/`: Node.js (Express/TypeScript), PostgreSQL pgvector, Auth/RBAC, CRUD loker & lamaran, S3 storage |
| **Florensius Panca Gati** | 23343006 | **Backend AI Lead** | Direktori `backend-ai/`: Python (FastAPI), ekstraksi dokumen, AI CV generator, LLM scoring, vector embedding, matching engine |

---

### 2.2 Persiapan Akun & Layanan Eksternal (PIC Ditugaskan)
- [x] Inisialisasi Git Repository, setup `.gitignore`, dan baseline project **[PIC: Seluruh Tim]**
- [ ] Penyediaan database PostgreSQL dengan ekstensi `pgvector` aktif (Supabase / Neon / Railway) **[PIC: Muhammad Gilang Ramadhan]**
- [ ] Penyediaan bucket privat Object Storage (Supabase Storage / Cloudflare R2 / AWS S3) **[PIC: Muhammad Gilang Ramadhan]**
- [ ] Konfigurasi akun Sentry (error tracking) dan Resend/Brevo (email transaksional) **[PIC: Muhammad Gilang Ramadhan]**
- [x] Konfigurasi akun API Key penyedia model AI (Google Gemini API & `gemini-embedding-001`) di `backend-ai/.env` **[PIC: Florensius Panca Gati]**
- [ ] Pendaftaran API Key Jooble Publisher API untuk agregasi lowongan kerja **[PIC: Florensius Panca Gati]**
- [ ] Setup board manajemen tugas di platform web (GitHub Projects / Trello / Linear) — *template backlog siap impor tersedia di `docs/backlog-board.csv`* **[PIC: Wira Fikri Ramadanu]**

---

### 2.3 Dokumen Legal, Privasi & Kepatuhan UU PDP
- [x] Draf & halaman Kebijakan Privasi (`/privacy`) serta Syarat Ketentuan (`/terms`) berstandar UU PDP No. 27/2022 *(siap review final)* **[PIC: Muhammad Gilang Ramadhan & Wira Fikri Ramadanu]**
- [x] Formulir persetujuan eksplisit (*Consent Form* via `ModalShell`) saat pertama kali pengguna mengunggah CV di `frontend/src/components/cv/cv-dropzone.tsx` **[PIC: Wira Fikri Ramadanu]**
- [ ] Aturan moderasi konten lowongan kerja untuk mencegah loker palsu/penipuan **[PIC: Muhammad Gilang Ramadhan]**
- [ ] Surat permohonan kemitraan data resmi ke Pasker ID / Kemnaker RI **[PIC: Seluruh Tim]**

---

### 2.4 Penyusunan Data Uji (*Test Datasets*)
- [ ] Pengumpulan 30–50 contoh berkas CV anonim/sintetis (.pdf dan .docx, ID & EN) **[PIC: Florensius Panca Gati]**
- [ ] Pengumpulan 100+ sampel data lowongan kerja (internal & hasil Jooble) **[PIC: Florensius Panca Gati]**
- [ ] **Golden Dataset:** 20 CV yang dinilai manual oleh manusia untuk benchmarking akurasi matching AI **[PIC: Seluruh Tim]**

---

### 2.5 Strategi Anggaran & Biaya Operasional (100% Gratis / Zero Budget)
Seluruh infrastruktur dan layanan eksternal MVP dirancang memanfaatkan paket gratis (*Free Tier / Free Community Credits*), sehingga total anggaran operasional adalah **Rp 0 (Sepenuhnya Gratis)**:

| Komponen Layanan | Penyedia Layanan & Skema Gratis | Biaya (IDR) | Penanggung Jawab Monitoring |
| :--- | :--- | :--- | :--- |
| **Web Frontend Hosting** | Vercel Hobby Plan (Gratis untuk Next.js) | **Rp 0** | Wira Fikri Ramadanu |
| **Database & pgvector** | Supabase Free Tier / Neon Postgres Free Tier (Termasuk 500 MB & pgvector) | **Rp 0** | Muhammad Gilang Ramadhan |
| **File Storage CV** | Supabase Storage Free Tier (Kapasitas 1 GB gratis) / Cloudflare R2 Free (10 GB) | **Rp 0** | Muhammad Gilang Ramadhan |
| **Backend API Hosting** | Render / Railway / Koyeb Free Tier | **Rp 0** | Muhammad Gilang Ramadhan |
| **Backend AI Hosting** | Render / Hugging Face Spaces / Lokal Development Free | **Rp 0** | Florensius Panca Gati |
| **Model AI & Embedding** | Google Gemini API (Free Tier: 15 RPM gratis) & Hugging Face Inference API | **Rp 0** | Florensius Panca Gati |
| **Job Aggregator API** | Jooble Publisher API (Akses Publisher Gratis dengan API Key) | **Rp 0** | Florensius Panca Gati |
| **Email Transaksional** | Resend Free Plan (Gratis hingga 3.000 email/bulan) | **Rp 0** | Muhammad Gilang Ramadhan |
| **Monitoring & Error Logging**| Sentry Developer Plan (Gratis hingga 5.000 event error/bulan) | **Rp 0** | Muhammad Gilang Ramadhan |
| **Domain & DNS** | Subdomain gratis Vercel (`*.vercel.app`) / GitHub Pages | **Rp 0** | Wira Fikri Ramadanu |
| **TOTAL BIAYA MVP** | **Zero Budget Strategy (100% Free Tier)** | **Rp 0** | **Seluruh Tim** |

---

## 3. Roadmap MVP & Pembagian Milestones (6 Minggu)

> 🎨 **Diagram Desain Interaktif:** [Buka Versi HTML Interaktif](diagrams/roadmap-mvp.html) · [Buka Berkas Vektor SVG](diagrams/roadmap-mvp.svg)

![Roadmap MVP 6 Minggu](diagrams/roadmap-mvp.svg)

<details>
<summary>Lihat Notasi Kode Gantt (Mermaid Timeline)</summary>

```mermaid
gantt
    title Roadmap Pengembangan MVP CareerMatch AI (6 Minggu)
    dateFormat  YYYY-MM-DD
    section Minggu 1: Setup & Riset Teknis
    Riset Teknis pgvector & DB Setup (Gilang)   :w1_1, 2026-11-10, 4d
    Riset Teknis LLM & Parser CV (Panca)        :w1_2, 2026-11-10, 4d
    Setup UI Theme & Base Scaffold (Wira)       :w1_3, 2026-11-10, 4d
    section Minggu 2: Core CV Engine
    Ekstraksi Teks PDF/DOCX (Panca)             :w2_1, after w1_2, 5d
    Prompt Profiling & Scoring LLM (Panca)      :w2_2, after w2_1, 5d
    Auth JWT, RBAC & Consent API (Gilang)       :w2_3, after w1_1, 5d
    UI Upload Dropzone & Kuesioner (Wira)       :w2_4, after w1_3, 5d
    section Minggu 3: Job & Vektor
    CRUD Lowongan & Search Filter (Gilang)      :w3_1, after w2_3, 4d
    Otomasi Embedding & Jooble Client (Panca)   :w3_2, after w2_2, 5d
    UI Scorecard CV & 5 Dimensi (Wira)          :w3_3, after w2_4, 4d
    section Minggu 4: Matching System
    Matching 2-Tahap Vector + LLM (Panca)       :w4_1, after w3_2, 5d
    UI Koreksi Profil & Feed Rekomendasi (Wira) :w4_2, after w3_3, 5d
    Application & Saved Jobs API (Gilang)       :w4_3, after w3_1, 4d
    section Minggu 5: Employer & Admin
    Dashboard Employer & Review Pelamar (Wira)  :w5_1, after w4_2, 5d
    API Status Pelamar & Moderasi Loker (Gilang):w5_2, after w4_3, 4d
    Sanitasi PII & Proteksi UU PDP (Gilang/Panca):w5_3, after w4_1, 4d
    section Minggu 6: Uji Coba & Launch
    Benchmarking Golden Dataset (Seluruh Tim)   :w6_1, after w5_1, 4d
    Peluncuran Beta Tertutup / Closed Pilot     :milestone, after w6_1, 0d
```

</details>

---

## 4. Checklist Tugas Rinci per Anggota Tim

### 4.1 Wira Fikri Ramadanu (NIM: 23343023) — *Frontend Lead*
> **Direktori Kerja:** `frontend/`  
> **Teknologi:** Next.js (App Router, TypeScript), Tailwind CSS, Lucide Icons, TanStack Query

#### A. Setup & Desain Sistem UI
- [x] Inisialisasi Next.js 14, Tailwind CSS, Lucide React, dan TypeScript config
- [x] Konfigurasi token warna tema (`primary`, `match-high`, `match-medium`, `match-low`) sesuai `docs/styleguide.md`
- [x] Setup HTTP Client (`src/lib/api.ts`) dengan penanganan token JWT dan error boundary
- [x] Implementasi responsivitas mobile-first (touch area minimal $44 \times 44\text{ px}$, navbar drawer/menu)

#### B. Modul Autentikasi & Akun Pengguna
- [x] Halaman Pendaftaran (*Register* di `/register`) dengan opsi seleksi role: `jobseeker` vs `employer`
- [x] Halaman Masuk (*Login* di `/login`) dengan email/password
- [x] Modal dialog Persetujuan Consent Pemrosesan Data Pribadi (UU PDP) sebelum unggah CV
- [x] Tab **Privasi & CV** pada popup profil pengguna: tombol hapus permanen dokumen CV (`DELETE /api/cvs/:id`) dan hapus akun permanen (`DELETE /api/users/me`, *Right to be Forgotten*)

#### C. Modul Pencari Kerja (Job Seeker)
- [x] Routing dashboard berbasis role (`/[role]/dashboard/*` untuk `user`, `company`, dan `admin` beserta sub-route `evaluasi`, `onboarding`, `dokumen`, `lowongan`, dan `riwayat/[id]`)
- [x] Halaman Evaluasi CV (`/user/dashboard/evaluasi`) dengan Drag-and-Drop Dropzone (.pdf / .docx maks 5 MB), validasi scan gambar, dan pintasan menuju Onboarding CV
- [x] Halaman Onboarding CV (`/user/dashboard/onboarding`) dengan halaman pengantar terpisah sebelum memulai *Multi-step Form Wizard* 5 langkah (Identitas, Pendidikan, Target Peran, Skill, Pengalaman/Proyek)
- [x] Halaman Riwayat Sesi & Konsultasi AI (`/user/dashboard/riwayat/[id]`) yang menyimpan hasil evaluasi/onboarding nyata (tanpa data dummy), menampilkan Circular Score Gauge (0–100), Diagram Radar 5 Dimensi, kartu solid Kekuatan Utama & Rekomendasi Perbaikan, serta chat konsultasi AI interaktif
- [x] Halaman Dokumen CV ATS (`/user/dashboard/dokumen`) dengan pratinjau lembar kertas ukuran A4 (`210 × 297 mm`) berformat **Harvard University ATS Resume Template** (`Education`, `Experience`, `Leadership & Activities`, `Skills & Interests`), modal **Edit Data**, serta tombol **Cetak / Unduh PDF**
- [x] Penyeragaman seluruh popup modal lintas halaman menggunakan `ModalShell` serta tata letak responsif mobile *fit-to-layout* & *Reveal Sidebar* (`frontend/`)
- [x] Halaman Lowongan Cocok (`/user/dashboard/lowongan`) dengan 3 tab (**Rekomendasi**, **Tersimpan**, **Lamaran Saya**), badge sumber (*Internal* vs *Jooble*), alasan kecocokan AI, label *missing skills*, penanda sudah dilamar, serta tombol lamar ke `/apply/[id]` (terhubung `POST /api/applications`) dan portal eksternal
- [x] Fitur simpan/bookmark lowongan untuk dibaca nanti (*Saved Jobs*)

#### D. Modul Pemberi Kerja (Company / Employer)
- [x] Formulir profil perusahaan (nama perusahaan, bidang industri, website, lokasi, *keywords* pencocokan skill, dan deskripsi) di `/company/dashboard/dokumen`
- [x] Modal popup pembuatan lowongan pekerjaan (judul, tipe kerja, lokasi, dan sinkronisasi *keywords* perusahaan) di `/company/dashboard` dan `/company/dashboard/lowongan`
- [x] Dashboard manajemen daftar lowongan aktif, toggle jeda/aktif, serta diagram analitik tren & funnel pelamar
- [x] Halaman daftar pelamar masuk (`/company/dashboard/evaluasi`) yang diurutkan otomatis berdasarkan skor kecocokan tertinggi dengan kode ATS anonim (*blind screening*)
- [x] Panel detail isi CV & profil pelamar di sistem serta ringkasan kecocokan AI tanpa atribut sensitif
- [x] Kontrol pembaruan status pelamar (*Reviewed*, *Shortlisted*, *Rejected*)

#### E. Modul Administrator Platform (Admin)
- [x] Dashboard ringkasan agregat jumlah *jobseeker* & *company* mitra serta tren pipeline AI (`/admin/dashboard`)
- [x] Halaman audit & verifikasi pendaftaran *company* calon mitra beserta kelengkapan legalitas NIB/NPWP (`/admin/dashboard/lowongan`)
- [x] Halaman pengaturan standarisasi global platform (ambang ATS, batas ukuran CV, format dokumen, aturan *blind screening*, dan retensi data) di `/admin/dashboard/evaluasi`
- [x] Halaman laporan eksekutif ekosistem & cetak PDF A4 (`/admin/dashboard/dokumen`)

---

### 4.2 Muhammad Gilang Ramadhan (NIM: 23346013) - *Backend Lead*
> **Direktori Kerja:** `backend-api/`  
> **Teknologi:** Node.js, Express (TypeScript), PostgreSQL, pgvector, JWT, Helmet, bcryptjs

#### A. Riset Teknis Backend API (pgvector & Pipeline Asinkron)
- [x] Menyiapkan driver `pg` Node.js dan skema `vector(1536)` di `backend-api/sql/schema.sql` serta fallback `local-json-vault`
- [x] Membangun orkestrasi pemanggilan HTTP ke `backend-ai` (`aiService.ts`) lengkap dengan timeout, fallback deterministik, dan pencocokan 2-tahap
- [x] Menerapkan proteksi privasi *blind screening* dan mekanisme hapus permanen dokumen CV (`DELETE /api/cvs/:id`)
- [ ] Uji coba mekanisme *pre-signed URL* upload file privat Object Storage cloud (kedaluwarsa 15 menit) untuk deployment produksi

#### B. Database & Infrastruktur Penyimpanan
- [x] Pembuatan skrip migrasi SQL tabel inti + ekstensi `vector` (`backend-api/sql/schema.sql`)
- [ ] Provisioning database PostgreSQL cloud (`Supabase` / `Neon`) dan mengaktifkan koneksi `DATABASE_URL` produksi
- [ ] Setup koneksi Object Storage cloud (`S3` / `Cloudflare R2` / `Supabase Storage`) untuk menggantikan vault lokal `backend-api/uploads/`

#### C. Keamanan, Autentikasi & Kepatuhan PDP
- [x] Implementasi hashing kata sandi aman menggunakan `bcryptjs`
- [x] Endpoint pendaftaran pengguna (`POST /api/auth/register`) dengan validasi role (`jobseeker`/`user`, `employer`/`company`) dan legalitas mitra
- [x] Endpoint masuk pengguna (`POST /api/auth/login`) yang menghasilkan token JWT terproteksi
- [x] Middleware otentikasi JWT dan otorisasi role (*Role-Based Access Control / RBAC*)
- [x] Middleware proteksi keamanan (*Helmet* & *CORS*)
- [ ] Tambahkan *Rate Limiting* ketat pada rute upload CV & login untuk environment produksi
- [x] Endpoint pencatatan persetujuan data pribadi (`pdpConsent`) saat registrasi
- [x] Endpoint penerimaan data kuesioner profil bagi pengguna tanpa CV (`POST /api/cvs/from-questionnaire` terhubung ke `/internal/v1/cv/analyze-text`)
- [x] Endpoint konsultasi chatbot evaluasi CV (`POST /api/cvs/chat` terhubung ke `/internal/v1/cv/chat`)
- [x] Endpoint penghapusan berkas CV permanen (`DELETE /api/cvs/:id`)
- [x] Endpoint penghapusan akun pengguna menyeluruh (`DELETE /api/users/me`)

#### D. API Manajemen Lowongan Kerja & Company (`Jobs & Company API`)
- [x] Endpoint pembuatan lowongan kerja oleh employer (`POST /api/jobs` & `POST /api/company/jobs`) lengkap dengan pembuatan `jobEmbedding` via `/internal/v1/embed`
- [x] Endpoint pembacaan daftar lowongan dengan filter kata kunci, lokasi, dan tipe kerja (`GET /api/jobs`) serta rekomendasi terurut AI (`GET /api/jobs/recommendations`)
- [x] Endpoint jeda/aktifkan lowongan (`PATCH /api/company/jobs/:id`) dan manajemen profil perusahaan (`GET/PUT /api/company/profile`)
- [ ] Logika deduplikasi lowongan eksternal & scheduled job auto-hide untuk lowongan kedaluwarsa (`expires_at`)

#### E. API Pengajuan Lamaran & Employer Review
- [x] Endpoint pengajuan lamaran kerja internal (`POST /api/applications`)
- [x] Endpoint peninjauan daftar pelamar lintas lowongan terurut skor ATS dalam mode *blind screening* (`GET /api/company/applicants`)
- [x] Endpoint pengubahan status pelamar oleh employer (`PATCH /api/company/applicants/:id/status`)
- [ ] Endpoint simpan dan hapus bookmark lowongan di sisi backend (`POST/DELETE /api/saved-jobs/:jobId`)

#### F. API Administrator Platform (Admin)
- [x] Endpoint ringkasan agregat ekosistem & pipeline AI (`GET /api/admin/overview`)
- [x] Endpoint audit & verifikasi pendaftaran perusahaan mitra (`GET /api/admin/partners`, `PATCH /api/admin/partners/:id/audit`)
- [x] Endpoint standarisasi global platform (`GET/PUT /api/admin/standards`) dan laporan eksekutif (`GET /api/admin/reports`)

---

### 4.3 Florensius Panca Gati (NIM: 23343006) - *Backend AI Lead*
> **Direktori Kerja:** `backend-ai/`  
> **Teknologi:** Python 3.11+, FastAPI, Pydantic v2, pdfplumber, python-docx, Google GenAI SDK (`gemini-2.5-flash`, `gemini-embedding-001`)

#### A. Riset Teknis Backend AI (LLM, Parser & Embedding)
- [x] Pengujian model Google Gemini API untuk latency, fallback model otomatis saat `404`, dan kestabilan structured JSON
- [x] Eksperimen ekstraksi teks CV berbagai layout (`.pdf` / `.docx`) dan deteksi scan foto kosong (`is_scanned`)
- [x] Perancangan prompt AI evaluasi CV, konsultasi chatbot, dan analisis teks kuesioner onboarding
- [x] Evaluasi model embedding 1536-dimensi (`gemini-embedding-001`) dwibahasa
- [x] Uji coba format normalisasi payload Jooble (`normalize_jooble`) dan Arbeitnow

#### B. Layanan Ekstraksi Teks Dokumen
- [x] Inisialisasi FastAPI, struktur Pydantic schemas, dan proteksi `X-Internal-Token`
- [x] Modul pembaca berkas PDF menggunakan `pdfplumber` dengan deteksi multi-kolom, tabel, gambar, dan scan kosong
- [x] Modul pembaca berkas DOCX menggunakan `python-docx` termasuk deteksi gaya *List Bullet* bawaan Word
- [x] Endpoint pemeriksaan ATS (`POST /internal/v1/cv/ats-check`), analisis lengkap file (`POST /internal/v1/cv/analyze`), dan analisis teks onboarding (`POST /internal/v1/cv/analyze-text`)

#### C. Sanitasi PII, Profil Terstruktur & Chatbot AI Bebas Bias
- [x] Fungsi pembersih data sensitif (`app/sanitization/sanitizer.py`) untuk menyaring label demografis UU PDP sebelum teks dikirim ke LLM
- [x] Implementasi *AI Blind Scoring* tanpa parameter usia, gender, agama, suku, atau status pernikahan
- [x] Ekstraktor profil terstruktur (`app/profile/extractor.py`) yang mengembalikan `fullName`, `headline`, `contactEmail`, `summary`, `skills` (`technical`/`soft`/`tools`), `experiences`, dan `education`
- [x] Penilaian kualitas CV 5 dimensi + `general_skill_score`, perbaikan regex kata kunci simbol (`C#`, `C++`), dan generator `strengths[]` deterministik
- [x] Endpoint konsultasi chatbot interaktif (`POST /internal/v1/cv/chat`) dengan konteks CV/karir, fallback deterministik, serta guard normalisasi Unicode, deteksi *prompt injection*, dan penolakan data demografis (`POST /internal/v1/chat`)
- [x] Dimensi publik terstruktur (`public_dimensions`), pelabelan sumber saran (`advice_source`: `gemini`/`rules`/`unavailable`), dan *graceful embedding fallback* (`matches_status: "unavailable"` agar HTTP `200` tetap terjaga saat kuota embedding habis)

#### D. Layanan Vektor & Text Embedding
- [x] Klien model embedding teks 1536-dimensi (`GeminiEmbedder`)
- [x] Pembuatan vektor otomatis untuk teks CV tersanitasi pada `/internal/v1/cv/analyze` dan `/internal/v1/cv/analyze-text`
- [x] Endpoint HTTP batch embedding (`POST /internal/v1/embed`) untuk kebutuhan vektor lowongan kerja di `backend-api`

#### E. Mesin Pencocokan Dua Tahap (Two-Stage Matching Engine)
- [x] Perluasan kamus keahlian lintas bidang menjadi **68 skill** (`skills.yaml` & `skill_labels.yaml`) serta pengisian `heading_aliases.yaml` dan `keyword_synonyms.yaml`
- [x] Endpoint `POST /internal/v1/match/stage2` dengan kapasitas **`MAX_CANDIDATES = 50`**, skor kecocokan 0-100, *verdict*, kutipan bukti (`evidence_in_text`), *missing_skills*, dan dukungan pencocokan *keywords* kustom perusahaan di luar kamus YAML
- [x] Verifikasi menyeluruh dengan **`196` unit test `pytest` lulus 100%** (mencakup ekstraksi, sanitasi, fallback LLM/embedding, guard keamanan chat, `public_dimensions`, dan pencocokan `stage2`)

#### F. Adaptor Penarikan Lowongan Eksternal
- [x] Modul normalisasi skema respons **Jooble** (`normalize_jooble`) dan **Arbeitnow** (`app/jobs/normalizer.py`)
- [ ] Implementasi klien HTTP live Jooble Publisher API (`JOOBLE_API_KEY`) dan cron job sinkronisasi periodik ke `backend-api`

---

## 5. Daftar Tugas yang Belum & Harus Dikerjakan (Per Anggota Tim)

Bagian ini memisahkan seluruh pekerjaan yang **masih belum selesai (`[ ]`)** dan **harus dikerjakan sebelum rilis beta / produksi**, dikelompokkan tegas sesuai peran masing-masing anggota tim.

### 5.1 Keputusan Arsitektur yang Sudah Dikunci Tim
1. **Lingkup Role Admin:** Admin hanya memantau metrik agregat ekosistem, mengaudit legalitas pendaftaran *company* calon mitra (NIB/NPWP), menetapkan standarisasi global, dan menyusun laporan eksekutif (tidak mengintervensi isi lowongan maupun seleksi kandidat internal milik *company*).
2. **Alur Onboarding & Evaluasi:** Onboarding (`/user/dashboard/evaluasi/onboarding`) menjadi sub-alur Evaluasi CV, sedangkan hasil analisis ditampilkan pada antarmuka Chatbot Interaktif (`/user/dashboard/hasil-evaluasi`) dan dokumen siap cetak memakai format **Harvard ATS** di `/user/dashboard/dokumen`.
3. **Retensi Data CV:** Mengikuti parameter standar global Admin (`retentionDays`, default `90` hari sebelum *auto-purge*).

---

### 5.2 Status Tugas — Wira Fikri Ramadanu (Danu) — *Frontend Lead* (`frontend/`)

| Prioritas | Status | Tugas yang Dikerjakan | Keterangan / Berkas Terkait |
| :--- | :---: | :--- | :--- |
| **Tinggi (Kode)** | [x] | **Sinkronisasi Bookmark (`Saved Jobs`) ke Backend** | Selesai di sisi frontend: `syncSavedJobIds()` (`GET /saved-jobs`) & `toggleSavedJob()` (`POST/DELETE /saved-jobs/:jobId`) di `frontend/src/lib/api.ts`, dihubungkan ke `dashboard/lowongan/page.tsx` & `jobs/page.tsx` dengan *fallback* aman ke `localStorage` sambil menunggu endpoint Gilang aktif. |
| **Tinggi (Legal UI)** | [x] | **Halaman Kebijakan Privasi, ToS & Consent Khusus Unggah CV** | Halaman `/privacy` (`frontend/src/app/privacy/page.tsx`) & `/terms` (`frontend/src/app/terms/page.tsx`) selesai beserta tautan di footer, `/register`, dan `sitemap.ts`, serta modal *Consent Form* (`pasbana_upload_consent_v1`) di `frontend/src/components/cv/cv-dropzone.tsx`. |
| **Sedang (Deploy)** | [ ] | **Deployment Frontend ke Vercel & Audit Staging** | **Sebagian selesai:** `frontend/.env.example`, `next.config.mjs`, `tsc --noEmit`, dan `npm run build` sudah terverifikasi lolos lokal (20 halaman/route). **Tersisa (eksternal):** push ke Vercel dengan `NEXT_PUBLIC_API_URL` produksi setelah `backend-api` Gilang live, lalu uji responsivitas mobile (`360px–430px`) & alur 3 role di staging. |
| **Pendukung** | [ ] | **Setup Board Manajemen Tugas (Platform Web)** | **Sebagian selesai:** daftar backlog tim siap impor tersedia di `docs/backlog-board.csv`. **Tersisa (eksternal):** impor file CSV tersebut ke GitHub Projects / Trello / Linear. |

---

### 5.3 Tugas yang Belum Dikerjakan — Muhammad Gilang Ramadhan (Gilang) — *Backend Lead* (`backend-api/`)

| Prioritas | Status | Tugas yang Harus Dikerjakan | Keterangan / Target Berkas |
| :--- | :---: | :--- | :--- |
| **Kritis (Kode)** | [ ] | **Endpoint Bookmark Persisten (`GET/POST/DELETE /api/saved-jobs`)** | Buat rute `/api/saved-jobs` & simpan relasinya per `userId` (`backend-api/src/routes/` & daftarkan di `backend-api/src/index.ts`). |
| **Kritis (Keamanan)** | [ ] | **Aktivasi *Rate Limiting* Login & Upload CV** | Paket `express-rate-limit` sudah ada di `package.json`; pasang limiter ketat di `/api/auth/login`, `/api/cvs/upload`, dan `/api/cvs/chat`. |
| **Tinggi (Kode)** | [ ] | **Deduplikasi Loker Eksternal & *Auto-Hide* `expires_at`** | Tambahkan filter `expires_at > NOW()`, scheduler/cron penyembunyian loker kedaluwarsa, serta deduplikasi `external_id` saat menerima hasil sinkronisasi Jooble di `backend-api/src/routes/jobRoutes.ts`. |
| **Tinggi (Infra DB)** | [ ] | **Provisioning PostgreSQL Cloud `pgvector` Produksi** | Aktifkan database PostgreSQL cloud (Supabase / Neon) dengan ekstensi `vector`, jalankan `backend-api/sql/schema.sql`, dan isi `DATABASE_URL` produksi untuk menggantikan mode `local-json-vault`. |
| **Tinggi (Infra File)** | [ ] | **Object Storage Cloud & *Pre-signed URL* (15 Menit)** | Pindahkan penyimpanan berkas CV fisik dari `backend-api/uploads/` ke Supabase Storage / Cloudflare R2 / AWS S3 lengkap dengan uji coba *pre-signed URL*. |
| **Sedang (Infra)** | [ ] | **Observabilitas (Sentry), Email Transaksional (Resend/Brevo) & Deploy** | Pasang pelacakan error Sentry + notifikasi email status lamaran/akun via Resend/Brevo, lalu deploy `backend-api` ke Render / Railway / Koyeb. |
| **Sedang (Aturan)** | [ ] | **Aturan Moderasi Anti-Loker Palsu & Draf Kebijakan Privasi UU PDP** | Susun aturan validasi/moderasi konten lowongan penipuan serta draf Kebijakan Privasi & ToS bersama Danu. |

---

### 5.4 Tugas yang Belum Dikerjakan — Florensius Panca Gati (Panca) — *Backend AI Lead* (`backend-ai/`)

| Prioritas | Status | Tugas yang Harus Dikerjakan | Keterangan / Target Berkas |
| :--- | :---: | :--- | :--- |
| **Kritis (Integrasi)** | [ ] | **Klien HTTP Live Jooble Publisher API & Sinkronisasi Berkala** | Daftarkan `JOOBLE_API_KEY` resmi, implementasikan penarikan HTTP lowongan Indonesia via `backend-ai/app/jobs/`, hubungkan ke `normalize_jooble()`, lalu kirim terjadwal ke `backend-api`. |
| **Tinggi (Dataset)** | [ ] | **Pengumpulan 30–50 CV Uji Anonim & 100+ Sampel Lowongan** | Kumpulkan sampel CV `.pdf`/`.docx` (Bahasa Indonesia & Inggris, variasi layout) serta 100+ data lowongan untuk uji regresi parser dan pencocokan. |
| **Tinggi (Kalibrasi)** | [ ] | **Benchmarking Akurasi AI dengan Golden Dataset (20 CV)** | Nilai 20 CV secara manual bersama tim lalu kalibrasi bobot skor ATS, dimensi publik, serta peringkat `stage2`. |
| **Sedang (Deploy)** | [ ] | **Deployment Service `backend-ai` Produksi** | Deploy FastAPI ke Render / Railway / Hugging Face Spaces dengan konfigurasi `.env` produksi (`GEMINI_API_KEY`, `GEMINI_MODEL`, `INTERNAL_TOKEN`, `LLM_ALLOW_MOCK=false`) dan verifikasi `/health`. |

---

### 5.5 Tugas Bersama Seluruh Tim (Sebelum Rilis Beta)
- [ ] **Uji *End-to-End* Lintas Role Terpadu:** Registrasi Company (NIB/NPWP) → Audit & Verifikasi Admin → Publikasi Loker (`embed` 1536d) → Registrasi Jobseeker (*Consent* UU PDP) → Upload / Onboarding CV Harvard ATS → Konsultasi Chat AI → Bookmark & Lamar Loker → Seleksi Kandidat oleh Company (*Blind Screening*).
- [ ] **Finalisasi Golden Dataset (20 CV):** Review bersama akurasi penilaian ATS dan skor kecocokan lowongan.
- [ ] **Finalisasi Kepatuhan & Kemitraan Resmi:** Pengesahan teks Kebijakan Privasi & ToS UU PDP serta pengiriman surat permohonan kemitraan data resmi ke Pasker ID / Kemnaker RI.
