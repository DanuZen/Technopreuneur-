# Backend API — PASBANA

> **Lead Pengembang:** Florensius Panca Gati (NIM: 23343006)  
> **Teknologi:** Node.js, Express 4.19, TypeScript, **Prisma ORM 6.19**, PostgreSQL Supabase (`pgvector` + **RLS**), JWT, `bcryptjs`, Helmet, `express-rate-limit`, Multer, Zod

## Ruang Lingkup & Fitur Terimplementasi
1. **Database & Prisma ORM:** Skema Prisma ([`prisma/schema.prisma`](prisma/schema.prisma)) beserta migrasi (`init`, `align_frontend_contract`, dan `enable_supabase_rls` untuk RLS pada seluruh 12 tabel `public`), terhubung melalui [`src/config/prisma.ts`](src/config/prisma.ts), [`src/store/prismaStore.ts`](src/store/prismaStore.ts), dan [`src/store/dataStore.ts`](src/store/dataStore.ts) (auto-seed Supabase + dukungan vektor `1536`-dimensi + fallback otomatis `local-json-vault`).
2. **Keamanan & Rate Limiting:** Autentikasi Email/Password + `bcryptjs`, JWT + RBAC (`jobseeker`, `employer`, `admin`), Helmet + CORS, serta *rate limiting* ketat (`src/middlewares/rateLimiter.ts`) pada `/api/auth/login`, `/api/auth/register`, `/api/cvs/upload`, `/api/cvs/from-questionnaire`, dan `/api/cvs/chat`.
3. **Evaluasi CV & Storage:** Persetujuan UU PDP (`pdpConsent`), unggah CV PDF/DOCX (maks 5 MB), kuesioner 5 langkah (`/api/cvs/from-questionnaire`), chatbot AI (`/api/cvs/chat`), serta layanan penyimpanan [`src/services/storageService.ts`](src/services/storageService.ts) dengan dukungan *pre-signed URL* 15 menit (`GET /api/cvs/:id/download-url`) dan fallback vault lokal.
4. **Manajemen Lowongan & Moderasi:** CRUD lowongan employer terverifikasi, filter/pencarian & rekomendasi AI, moderasi anti-loker palsu (`src/utils/jobModeration.ts`), serta bookmark persisten (`GET`/`POST`/`DELETE /api/saved-jobs`).
5. **Lamaran, Blind Screening & Admin:** Quick Apply (`/api/applications`), daftar pelamar teranonimisasi (`Kandidat #ATS-xxx`), pembaruan status pelamar, audit legalitas mitra (NIB/NPWP), dan standar platform (`/api/admin/*`).
6. **UU PDP (*Right to be Forgotten*):** Hapus permanen CV (`/api/cvs/:id`) maupun akun beserta seluruh datanya (`/api/users/me`).

## Cara Menjalankan Layanan Lokal

1. Masuk ke direktori dan pasang dependensi (otomatis menjalankan `postinstall: prisma generate`):
   ```bash
   cd backend-api
   npm install
   ```

2. Konfigurasi environment:
   ```bash
   copy .env.example .env
   # Sesuaikan DATABASE_URL Supabase, JWT_SECRET, SUPABASE_URL, SUPABASE_KEY,
   # SUPABASE_SECRET_KEY, AI_SERVICE_URL, AI_INTERNAL_TOKEN, dan SENTRY_DSN (opsional)
   ```

3. Sinkronkan migrasi Prisma (jika memakai database baru):
   ```bash
   npx prisma migrate deploy
   ```

4. Jalankan mode pengembangan atau build produksi:
   ```bash
   npm run dev
   # atau build & start:
   npm run build && npm start
   ```

5. Server berjalan di [http://localhost:5000](http://localhost:5000) — cek status di `GET /health` (`storageMode: "supabase-postgresql-prisma"`).
   *(Tersedia [`Dockerfile`](Dockerfile), [`Procfile`](Procfile), dan [`render.yaml`](render.yaml) untuk deployment produksi.)*
