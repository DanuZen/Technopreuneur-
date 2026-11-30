# Backend API — PASBANA

> **Lead Pengembang:** Florensius Panca Gati (NIM: 23343006)  
> **Teknologi:** Node.js, Express 4.19, TypeScript, PostgreSQL (`pgvector`) / `local-json-vault`, JWT, bcryptjs, Helmet, Multer, Zod

## Ruang Lingkup Tanggung Jawab
1. Skema 7 tabel database pada [`sql/schema.sql`](sql/schema.sql) (`users`, `profiles`, `companies`, `cvs`, `jobs`, `applications`, `admin_standards`) dengan dukungan `pgvector` serta fallback otomatis ke penyimpanan lokal `local-json-vault` (`data/db.json`).
2. Autentikasi pengguna (Email/Password + `bcryptjs`, JWT token, role-based middleware: `jobseeker`, `employer`, `admin`).
3. Endpoint persetujuan UU PDP (`pdpConsent`), unggah CV PDF/DOCX (maks 5 MB), dan penyusunan CV dari kuesioner 5 langkah (`/api/cvs/from-questionnaire`).
4. CRUD lowongan pekerjaan untuk employer terverifikasi, filter/pencarian lowongan, serta bookmark lowongan.
5. Pengajuan lamaran internal 1-klik (`/api/applications`) dengan *blind screening* (`Kandidat #ATS-xxx`) dan pembaruan status pelamar.
6. Audit legalitas mitra perusahaan (NIB/NPWP) dan pengelolaan standar platform oleh Admin (`/api/admin/*`).
7. Hak penghapusan data permanen (*Right to be Forgotten*) untuk berkas CV (`/api/cvs/:id`) maupun akun beserta seluruh datanya (`/api/users/me`).

## Cara Menjalankan Layanan Lokal

1. Masuk ke direktori:
   ```bash
   cd backend-api
   ```

2. Pasang dependensi:
   ```bash
   npm install
   ```

3. Konfigurasi environment:
   ```bash
   copy .env.example .env
   # Sesuaikan JWT_SECRET, AI_SERVICE_URL, AI_INTERNAL_TOKEN (dan DATABASE_URL bila memakai PostgreSQL)
   ```

4. Jalankan mode pengembangan:
   ```bash
   npm run dev
   ```

5. Server berjalan di:
   [http://localhost:5000](http://localhost:5000) (cek status lewat `GET /health`)
