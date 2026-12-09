# Panduan Praktis Update & Deploy Fly.io (Untuk Gilang)

Dokumen ini berisi daftar ringkas hal yang perlu dicek dan dijalankan setelah pembaruan kode terbaru (perbaikan auth, penyimpanan CV, pembaruan **Struktur & Format Harvard ATS** di `backend-ai`, perluasan field Harvard CV + penghapusan Login Cepat, CRUD lowongan, dan **verifikasi email kustom pasca-registrasi**).

---

## 1. Mana yang Perlu Deploy Ulang?

| Layanan / Bagian | Perlu Deploy Ulang? | Catatan Penting |
| :--- | :--- | :--- |
| **`backend-api/` (Fly.io)** | **Ya (Wajib)** | Memuat dependensi `nodemailer` & `jimp`, layanan email HTML bermerek Pasbana (`src/services/emailService.ts`), verifikasi email & **reset kata sandi (`/forgot-password`, `/reset-password`)**, login email *strict* (*case-sensitive*), sinkronisasi field Harvard, CRUD lowongan employer + **pengaturan `applicationRequirements` (`Wajib Cek CV`, `minAtsScore`, wajib portofolio/sertifikat)**, **upload & kompresi otomatis foto lampiran (`jimp` maks. 1600px) + unduh aman** (`POST /api/applications`, `GET /api/applications/:id/attachments/:type`) ke Supabase Storage (`STORAGE_BUCKET`), serta **pembersihan file yatim, retensi `retentionDays`, & UU PDP** (`DELETE /api/users/me` / `DELETE /api/company/jobs/:id`). Pastikan bucket `careermatch-cv-vault` di Supabase mengizinkan `application/pdf`, `application/zip`, `image/png`, `image/jpeg` (atau kosongkan pembatasan MIME). [`Dockerfile`](../backend-api/Dockerfile) sudah memuat build-time `ARG DATABASE_URL` untuk `prisma generate`. |
| **`backend-ai/` (Fly.io)** | **Ya (Wajib)** | Ada pengecekan baru **Struktur & Format Harvard ATS** (`UNSTRUCTURED_NO_BULLETS`, `NO_SECTION_HEADINGS`, `FIRST_PERSON_PRONOUNS`, `MISSING_GRADUATION_YEAR`, `MISSING_LEADERSHIP_SECTION`) dan ekstraksi `contactPhone`, `gpa`, `languages`, serta link portofolio di `profile/extractor.py`. Tidak ada penambahan environment variable baru. |
| **Database & Auth Supabase** | **Otomatis / Opsional `migrate deploy`** | Ada migrasi Prisma baru `20261209153000_job_requirements_and_application_attachments` (kolom `application_requirements` pada `jobs` & kontak/lampiran pada `applications`). `prismaStore.ts` otomatis menjalankan `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` saat startup sehingga **tidak crash** meski belum menjalankan `npx prisma migrate deploy`. Tidak ada env variable baru (lampiran memakai `SUPABASE_URL`, `SUPABASE_SECRET_KEY`/`SUPABASE_SERVICE_ROLE_KEY`, dan `STORAGE_BUCKET` yang sudah ada). |
| **Frontend (`frontend/`)** | **Otomatis lewat Git** | Mengikuti build Vercel dari branch `main` (redirect `/register` → `/login`, popup cek email + Buka Gmail, penghapusan tombol Login Cepat, form kuesioner & Edit Data Harvard lengkap, serta ekspor PDF Harvard A4 yang identik dengan pratinjau). |

---

## 2. Langkah Deploy `backend-api` di Fly.io

### Langkah 1 — Ambil Kode Terbaru
Pastikan repo lokal sudah berada di commit terbaru `main`:

```bash
git pull origin main
```

### Langkah 2 — Set Secrets Email Verifikasi di Fly.io
Agar email verifikasi HTML kustom Pasbana benar-benar terkirim ke inbox pendaftar baru, tambahkan secrets di **Fly.io Dashboard → App Backend → Secrets** atau jalankan salah satu opsi CLI di bawah (ganti `<nama-app-backend-api>` sesuai nama app di Fly.io). Pastikan `FRONTEND_URL` mengarah ke domain frontend produksi (`https://pasbana.dann.studio`) karena dipakai untuk tautan tombol verifikasi sekaligus URL logo `icon.png` di header email.

#### Opsi A (Paling Praktis): Gmail SMTP via App Password
Cocok jika belum memakai domain email khusus (`noreply@domain.com`):

1. Buka akun Google pengirim → **Keamanan (Security)** → pastikan **Verifikasi 2 Langkah (2-Step Verification)** aktif.
2. Buka menu **Sandi Aplikasi (App Passwords)** → buat sandi baru (mis. nama `Pasbana Fly`), salin **16 digit** kode tanpa spasi.
3. Jalankan:

```bash
fly secrets set -a <nama-app-backend-api> \
  FRONTEND_URL="https://pasbana.dann.studio" \
  SMTP_HOST="smtp.gmail.com" \
  SMTP_PORT="465" \
  SMTP_USER="alamat.pengirim@gmail.com" \
  SMTP_PASS="16digitapppassword" \
  SMTP_FROM="Pasbana <alamat.pengirim@gmail.com>"
```

#### Opsi B (Alternatif Domain Sendiri): Resend API
Jika sudah memverifikasi domain di Resend:

```bash
fly secrets set -a <nama-app-backend-api> \
  FRONTEND_URL="https://pasbana.dann.studio" \
  RESEND_API_KEY="re_xxxxxxxxxxxxxxxxx" \
  RESEND_FROM_EMAIL="Pasbana <noreply@pasbana.dann.studio>"
```

> **Catatan Fail-Safe:** Selama `SMTP_USER`/`SMTP_PASS` maupun `RESEND_API_KEY` belum diisi di Fly.io, pendaftar baru **tidak akan terkunci** di halaman login. Begitu salah satu opsi di atas aktif, sistem otomatis mengirim email verifikasi dan mewajibkan klik tautan verifikasi sebelum login.

### Langkah 3 — Deploy Ulang ke Fly.io
Jalankan dari folder `backend-api/`:

```bash
cd backend-api
fly deploy
```

Lanjutkan juga deploy ulang `backend-ai/` agar pengecekan Struktur & Format Harvard ATS terbaru aktif:

```bash
cd ../backend-ai
fly deploy
```

---

## 3. Checklist Pengecekan Setelah Deploy (1 Menit)

1. **Cek Health Backend API:**
   Buka `https://<domain-backend-api-fly>/health` → pastikan respons menunjukkan:
   - `"status": "healthy"`
   - `"storageMode": "supabase-postgresql-prisma"`
2. **Cek Alur Registrasi & Verifikasi Email:**
   - Daftar akun baru di `/register` menggunakan email aktif (mis. Gmail).
   - Pastikan setelah klik daftar langsung pindah ke `/login` dan muncul popup **Cek Email Verifikasi**.
   - Buka inbox (atau folder Spam jika percobaan awal Gmail SMTP), pastikan header email tampil rapi bersama logo Pasbana dan detail akun, lalu klik tombol **Verifikasi Email Sekarang**.
   - Pastikan halaman login menampilkan banner verifikasi berhasil dan akun langsung bisa login normal.
3. **Cek Strict Email & Reset Kata Sandi:**
   - Pastikan login menolak penulisan email dengan huruf besar/kecil berbeda (*case-sensitive*) dan mengembalikan status `401`.
   - Klik **Lupa kata sandi?** di `/login`, kirim tautan reset, lalu pastikan email reset masuk dan kata sandi baru berhasil disimpan.
4. **Cek Syarat Lowongan & Unggah Berkas Pelamar:**
   - Di dashboard Company (`Lowongan`), ubah salah satu lowongan dengan menyalakan `Wajib Cek CV ATS` / `Wajib Unggah Berkas Portofolio` / `Sertifikat` lalu simpan.
   - Di dashboard Pelamar (`/user/dashboard/lowongan/apply/[id]`), pastikan checklist syarat muncul, pelamar tanpa CV terblokir, dan unggahan berkas portofolio/sertifikat tersimpan dan dapat diunduh dari panel **Kandidat Masuk** Company.
