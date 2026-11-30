# Daftar Rancangan *Over-Engineering* dari PR #3 (Panca) untuk Tahap Lanjutan — PASBANA

Dokumen ini khusus merangkum bagian-bagian dari skema Prisma PR #3 (**Florensius Panca Gati** — `backend-api/prisma/schema.prisma` & `migrations/20261130170800_init`) yang sudah ada di database Supabase, namun bersifat ***over-engineering* dan belum dibutuhkan pada fase MVP saat ini**, sehingga ditunda untuk diaktifkan di masa depan.

---

### 1. Pemisahan `cvs` ↔ `cv_profiles` dan Tabel `matches`
* **Yang dibuat di skema Panca:**
  * Memecah data CV menjadi dua tabel (`cvs` dan `cv_profiles`), lengkap dengan kolom tambahan `verified_by_user`, `target_field`, dan `languages`.
  * Menambahkan tabel `matches` (`vector_score`, `llm_score`, `reasons`, `missing_skills`, `verdict`).
* **Mengapa belum perlu untuk MVP:**
  * Kontrak frontend (`CVAnalysisResult`) membaca profil, skor ATS, 5 dimensi, dan saran dalam satu kesatuan objek CV, sementara pencocokan lowongan dihitung dinamis melalui `backend-ai` (`/internal/v1/match/stage2`) tanpa menyimpan snapshot ke tabel `matches`.
  * Saat ini `prismaStore.ts` masih menggabungkan `cvs` + `cv_profiles` agar tetap kompatibel dengan frontend.
* **Kapan diaktifkan nanti:** Saat sistem membutuhkan riwayat revisi koreksi profil CV oleh pengguna dan caching/histori hasil matching yang persisten di tabel `matches`.

---

### 2. Tabel `consents` dan `ai_usage_logs` Terpisah
* **Yang dibuat di skema Panca:**
  * Tabel `consents` (`consent_type`, `policy_version`, `accepted_at`) untuk audit histori persetujuan UU PDP.
  * Tabel `ai_usage_logs` (`feature`, `tokens_prompt`, `tokens_completion`, `quota_used_tokens`, `cost`) untuk pelacakan kuota dan biaya pemakaian LLM per pengguna.
* **Mengapa belum perlu untuk MVP:**
  * Frontend saat ini hanya mengirim boolean `pdpConsent: boolean` saat registrasi dan belum memiliki UI/endpoint pembatasan kuota token atau paket berbayar.
* **Kapan diaktifkan nanti:** Saat penerapan skema langganan/kuota AI bulanan (mis. batas analisis gratis per bulan) dan kebutuhan audit versi kebijakan privasi secara historis.

---

### 3. Kolom & Constraint Aggregator Eksternal pada `jobs`
* **Yang dibuat di skema Panca:**
  * Kolom `external_id`, `apply_url`, `expires_at`, indeks `jobs_status_expires_at_idx`, serta `CHECK source IN ('internal', 'jooble', 'karirhub')`.
* **Mengapa belum perlu untuk MVP:**
  * Sumber lowongan eksternal (Jooble / Karirhub Kemnaker) belum diaktifkan pada MVP pameran saat ini; seluruh lowongan aktif bersumber dari employer internal.
* **Kapan diaktifkan nanti:** Saat integrasi *job aggregator* eksternal diaktifkan lengkap dengan deduplikasi `external_id` dan penjadwalan *auto-hide* lowongan kedaluwarsa (`expires_at`).

---

### 4. Mekanisme *Soft Delete* (`deleted_at` pada `users` & `cvs`)
* **Yang dibuat di skema Panca:**
  * Kolom nullable `deleted_at` di tabel `users` dan `cvs`.
* **Mengapa belum perlu untuk MVP:**
  * Kontrak UI (*"Hapus Akun Saya"* / *"Hapus Permanen"*) dan endpoint `DELETE /api/users/me` serta `DELETE /api/cvs/:id` menerapkan penghapusan permanen (*hard delete*) agar langsung memenuhi prinsip *Right to be Forgotten* UU PDP tanpa risiko kebocoran bila lupa memfilter `deleted_at IS NULL`.
* **Kapan diaktifkan nanti:** Hanya jika suatu saat diperlukan masa tenggang pemulihan akun (*grace period*) yang disertai filter global `deleted_at IS NULL` dan cron *auto-purge* permanen.

---

### 5. Optimasi Vektor Native `Unsupported("vector(1536)")` & Query HNSW Langsung
* **Yang dibuat di skema Panca:**
  * Tipe `Unsupported("vector(1536)")` pada `cv_profiles.embedding` dan `jobs.embedding` serta indeks HNSW `jobs_embedding_hnsw_idx` di PostgreSQL.
* **Mengapa belum dimanfaatkan penuh di MVP:**
  * Prisma tidak mendukung operasi baca/tulis tipe `pgvector` secara native sehingga tetap membutuhkan `$queryRawUnsafe`/`$executeRawUnsafe`. Pada skala MVP, `prismaStore.ts` sudah menyimpan & memuat vektornya lewat raw SQL, sementara perhitungan *cosine similarity* masih dilakukan cepat oleh `backend-ai` / `aiService.ts`.
* **Kapan diaktifkan nanti:** Saat jumlah lowongan mencapai ribuan–puluhan ribu baris dan pencarian top-K harus dieksekusi langsung di PostgreSQL menggunakan operator kosinus `<=>` dengan indeks HNSW.
