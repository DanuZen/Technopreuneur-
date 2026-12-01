# Frontend Web App — PASBANA

> **Lead Pengembang:** Wira Fikri Ramadanu (NIM: 23343023)  
> **Teknologi:** Next.js 14 (App Router, React 18, TypeScript), Tailwind CSS, Lucide React

## Ruang Lingkup Tanggung Jawab
1. Desain antarmuka mobile-first responsif berpedoman pada `docs/styleguide.md`, termasuk landing page full-slide *fit-to-viewport* non-scrollable (`360px–430px`) dan *Reveal Sidebar*.
2. Halaman Autentikasi (`/login`, `/register` dengan seleksi role & tautan UU PDP) serta halaman legal `/privacy` dan `/terms`.
3. Komponen Dropzone Drag-and-Drop file CV (`.pdf`/`.docx`, maks 5 MB, deteksi scan kosong) dengan modal *Consent Form* persetujuan UU PDP sebelum unggah CV pertama kali.
4. Evaluasi CV, kuesioner onboarding 5 langkah, visualisasi skor 5 dimensi, konsultasi chatbot AI, dan ekspor PDF A4 berformat **Harvard ATS CV Template**.
5. Feed rekomendasi & pencocokan lowongan kerja dengan kartu *missing skills*, bukti kutipan, serta sinkronisasi bookmark (`/api/saved-jobs`) dan lamaran (`/apply/[id]`).
6. Dashboard 3 role (`user`, `company`, dan `admin`), termasuk manajemen lowongan, *blind screening* pelamar, dan audit legalitas mitra.

## Cara Menjalankan Aplikasi Lokal

1. Masuk ke direktori:
   ```bash
   cd frontend
   ```

2. Pasang dependensi:
   ```bash
   npm install
   ```

3. Konfigurasi file environment:
   ```bash
   copy .env.example .env.local
   # Sesuaikan NEXT_PUBLIC_API_URL, NEXT_PUBLIC_SENTRY_DSN, dan
   # BACKEND_API_URL untuk rewrite produksi di Vercel
   ```

4. Jalankan server pengembangan Next.js:
   ```bash
   npm run dev
   ```

5. Buka di browser:
   [http://localhost:3000](http://localhost:3000)

