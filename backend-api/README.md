# Backend API — CareerMatch AI

> **Lead Pengembang:** Florensius Panca Gati (NIM: 23343006)  
> **Teknologi:** Node.js, Express, TypeScript, PostgreSQL (`pgvector`), Prisma ORM, RLS (*Row-Level Security*), JWT, Helmet

## Ruang Lingkup Tanggung Jawab
1. Perancangan dan migrasi 10 tabel database sesuai `docs/workflow.md` menggunakan Prisma ORM & SQL `pgvector`.
2. Penerapan PostgreSQL **RLS (*Row-Level Security*)** pada tabel sensitif untuk isolasi akses per `userId`/`companyId`, serta indexing B-Tree & HNSW vektor.
3. Autentikasi pengguna (Email/Password + bcrypt, JWT token, role-based middleware: `jobseeker`, `employer`, `admin`) & *rate limiting* (`express-rate-limit`).
4. Endpoint pencatatan persetujuan UU PDP (*Consent API*).
5. Generator Pre-signed URL aman (15 menit) untuk upload berkas CV ke object storage cloud.
6. CRUD Lowongan pekerjaan untuk employer, deduplikasi loker eksternal (`Jooble`), *auto-hide* `expires_at`, dan filter kueri pencarian kerja.
7. Pengajuan lamaran internal (*Quick Apply*), endpoint bookmark persisten (`/api/saved-jobs`), dan pembaruan status pelamar.
8. Hak penghapusan data permanen (*Right to be Forgotten*) untuk kepatuhan UU PDP.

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
   # Sesuaikan DATABASE_URL dan JWT_SECRET
   ```

4. Jalankan mode pengembangan:
   ```bash
   npm run dev
   ```

5. Server berjalan di:
   [http://localhost:5000](http://localhost:5000)

