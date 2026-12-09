# Spesifikasi Implementasi Backend — Syarat Lamaran, Wajib Cek CV & Unggah Berkas Pelamar

Dokumen ini menjadi panduan implementasi lanjutan untuk **Panca (Backend Lead)** dan **Gilang (Backend AI Lead)** atas pembaruan UI pada sisi frontend:
- Halaman lamar kerja pelamar: [apply-job-view.tsx](file:///d:/WAGZ/PROJEK/PRIBADI/TECHNOPRENEUR/Technopreuneur-/frontend/src/components/dashboard/apply-job-view.tsx)
- Pengaturan syarat lowongan & peninjau berkas pelamar perusahaan: [role-subpages.tsx](file:///d:/WAGZ/PROJEK/PRIBADI/TECHNOPRENEUR/Technopreuneur-/frontend/src/components/dashboard/role-subpages.tsx)
- Helper sementara di frontend: [job-requirements.ts](file:///d:/WAGZ/PROJEK/PRIBADI/TECHNOPRENEUR/Technopreuneur-/frontend/src/lib/job-requirements.ts)

Saat ini seluruh aturan persyaratan lowongan dan lampiran berkas sudah berfungsi di **frontend** (menggunakan `localStorage` untuk setting per lowongan dan serialisasi terstruktur pada `coverLetter` untuk kompatibilitas API existing). Dokumentasi ini merinci perubahan **Prisma schema**, **Supabase Storage**, dan **REST API** agar seluruh data tersimpan permanen di server dan divalidasi di backend.

---

## 1. Perubahan Skema Database (`backend-api/prisma/schema.prisma`)

### A. Model `Job` (`jobs`)
Tambahkan kolom JSONB `application_requirements` agar perusahaan dapat menyimpan kebijakan dokumen per lowongan langsung di PostgreSQL:

```prisma
model Job {
  // ... kolom existing ...
  applicationRequirements Json @default("{\"requireCvCheck\":true,\"minAtsScore\":0,\"requirePortfolio\":false,\"requireCertificate\":false,\"documentNote\":\"\"}") @map("application_requirements") @db.JsonB
}
```

**Bentuk JSON `applicationRequirements`:**
```json
{
  "requireCvCheck": true,
  "minAtsScore": 70,
  "requirePortfolio": true,
  "requireCertificate": false,
  "documentNote": "Sertakan studi kasus backend API dan sertifikat pelatihan terbaru."
}
```

### B. Model `Application` (`applications`)
Tambahkan kolom terstruktur untuk detail kontak pelamar dan metadata/path berkas yang diunggah ke Supabase Storage:

```prisma
model Application {
  // ... kolom existing ...
  applicantPhone        String? @map("applicant_phone") @db.VarChar(40)
  applicantCity         String? @map("applicant_city") @db.VarChar(120)
  portfolioUrl          String? @map("portfolio_url") @db.Text
  portfolioFileName     String? @map("portfolio_file_name") @db.VarChar(255)
  portfolioStoragePath  String? @map("portfolio_storage_path") @db.Text
  certificateTitle      String? @map("certificate_title") @db.VarChar(180)
  certificateFileName   String? @map("certificate_file_name") @db.VarChar(255)
  certificateStoragePath String? @map("certificate_storage_path") @db.Text
}
```

---

## 2. Penyimpanan Berkas (Supabase Storage)

Buat atau gunakan bucket privat khusus lampiran lamaran (atau sub-folder dalam bucket CV yang sudah ada, dengan aturan akses per role + retensi UU PDP):
- **Bucket / Prefix yang Disarankan:** `application-attachments/{userId}/{jobId}/`
  - `portfolio_{timestamp}_{sanitizedFileName}`
  - `certificate_{timestamp}_{sanitizedFileName}`
- **Validasi Server:**
  - Maksimal ukuran per file: `5 MB` (`5 * 1024 * 1024` bytes)
  - Ekstensi / MIME yang diizinkan:
    - Portofolio: `.pdf`, `.zip`, `.png`, `.jpg`, `.jpeg`
    - Sertifikat: `.pdf`, `.png`, `.jpg`, `.jpeg`
- **Unduh Aman oleh Rekruter:**
  - Jangan pernah mengekspos public URL permanen ke berkas pelamar.
  - Sediakan endpoint **Signed URL** berdurasi singkat (misal 60–300 detik) hanya jika perusahaan tersebut adalah pemilik `jobId` terkait (`company.ownerUserId === req.user.id`).

---

## 3. Perubahan Endpoint API (`backend-api/src/routes/`)

### A. Perusahaan — Buat & Perbarui Lowongan (`companyRoutes.ts`)
Endpoint existing:
- `POST /api/company/jobs`
- `PUT /api/company/jobs/:id`
- `GET /api/company/jobs`
- `GET /api/jobs` (publik / jobseeker) dan `GET /api/jobs/recommended`

**Request Body Tambahan (`POST` / `PUT /api/company/jobs`):**
Frontend saat ini sudah mengirim field `applicationRequirements` pada payload JSON:
```json
{
  "title": "Backend Node.js Engineer",
  "location": "Bandung (Remote)",
  "type": "Full-time",
  "salaryRange": "Rp 8.500.000 - Rp 12.000.000",
  "description": "...",
  "requiredSkills": ["Node.js", "TypeScript", "PostgreSQL"],
  "applicationRequirements": {
    "requireCvCheck": true,
    "minAtsScore": 75,
    "requirePortfolio": true,
    "requireCertificate": false,
    "documentNote": "Lampirkan repo GitHub atau PDF portofolio proyek."
  }
}
```
**Tugas Backend:**
1. Validasi dan sanitasi `applicationRequirements` (`minAtsScore` `0..100`, boolean flags, `documentNote` max ~500 char).
2. Kembalikan `applicationRequirements` pada response `GET /api/company/jobs`, `POST/PUT /api/company/jobs`, `GET /api/jobs`, dan `GET /api/jobs/recommended` agar pelamar di frontend selalu membaca setting terbaru langsung dari database (lintas perangkat).

### B. Pelamar — Kirim Lamaran + Berkas (`applicationRoutes.ts`)
Endpoint existing: `POST /api/applications`

**Opsi Implementasi Upload (Pilih salah satu):**
1. **`multipart/form-data` langsung ke `POST /api/applications`** (menggunakan `multer` dengan memory storage batas `5 MB` per file), dengan field:
   - `jobId` (string, wajib)
   - `coverLetter` (string, opsional)
   - `applicantPhone` (string, wajib/opsional)
   - `applicantCity` (string)
   - `portfolioUrl` (string URL valid)
   - `certificateTitle` (string)
   - `portfolioFile` (file biner, opsional/wajib sesuai setting lowongan)
   - `certificateFile` (file biner, opsional/wajib sesuai setting lowongan)
2. **Pre-signed Upload** ke endpoint `POST /api/applications/upload-url` terlebih dahulu lalu mengirimkan `portfolioStoragePath` & `certificateStoragePath` ke `POST /api/applications` (JSON).

**Validasi Server-Side Wajib pada `POST /api/applications`:**
1. Ambil record `Job` (`applicationRequirements`) dan CV terbaru user (`Cv` + `CvProfile.overallScore` dan `User.hasCompletedCvCheck`).
2. Jika `requireCvCheck === true`:
   - Tolak dengan HTTP `400 Bad Request` apabila user belum memiliki CV terevaluasi (`!latestCv || !latestCv.cvProfile`).
   - Pesan error yang disarankan: `"Lowongan ini mewajibkan Evaluasi CV ATS sebelum melamar."`
3. Jika `requireCvCheck === true && minAtsScore > 0`:
   - Jika `latestCv.cvProfile.overallScore < minAtsScore`, tolak dengan HTTP `400 Bad Request`:
     `"Skor CV ATS Anda belum memenuhi ambang minimal lowongan ini."`
4. Jika `requirePortfolio === true` dan tidak ada `portfolioFile` yang valid:
   - Tolak dengan HTTP `400 Bad Request`.
5. Jika `requireCertificate === true` dan tidak ada `certificateFile` yang valid:
   - Tolak dengan HTTP `400 Bad Request`.
6. **Blind Screening (UU PDP):** Nama asli/email tidak perlu ditampilkan jika mode blind screening perusahaan aktif (`codeName` tetap digunakan seperti sekarang), sedangkan file portofolio/sertifikat sebaiknya tetap melalui peninjauan aman oleh rekruter terverifikasi.

### C. Perusahaan — Daftar Pelamar & Unduh Berkas (`applicationRoutes.ts`)
Endpoint existing: `GET /api/applications/job/:jobId` (dan `GET /api/company/applicants`)

Tambahkan objek `attachments` pada setiap item kandidat yang dikembalikan:
```json
{
  "id": "app-123",
  "codeName": "Kandidat #A19F",
  "roleApplied": "Backend Node.js Engineer",
  "atsScore": 85,
  "status": "submitted",
  "coverLetter": "...",
  "applicantCity": "Padang",
  "applicantPhone": "0812xxxx",
  "attachments": {
    "portfolioUrl": "https://github.com/contoh",
    "portfolioFileName": "portfolio-api.pdf",
    "certificateTitle": "AWS Cloud Practitioner",
    "certificateFileName": "aws-cert.pdf"
  }
}
```
Dan tambahkan endpoint signed download:
- `GET /api/applications/:applicationId/attachments/:type` (`type` = `portfolio` | `certificate`)
  - Cek otorisasi bahwa pemanggil adalah `employer` pemilik `job.companyId` atau `admin`.
  - Generate signed URL dari Supabase Storage lalu redirect (`302`) atau kembalikan `{ url }`.

---

## 4. Transisi Integrasi Frontend Saat Backend Siap

Saat seluruh endpoint di atas sudah dideploy ke backend:
1. Di `frontend/src/lib/api.ts`: tambahkan `applyJobWithAttachments(formData: FormData)` (atau multipart support pada `api.applyJob`) serta helper `getAttachmentDownloadUrl(applicationId, type)`.
2. Di `frontend/src/components/dashboard/apply-job-view.tsx`:
   - Simpan objek `File` asli pada state (`portfolioRawFile`, `certificateRawFile`), bukan hanya metadata.
   - Prioritaskan `job.applicationRequirements` dari response server sebelum fallback ke `getJobRequirements(job.id)`.
3. Di `frontend/src/components/dashboard/role-subpages.tsx`:
   - Tampilkan tombol **"Unduh Berkas"** pada panel `CompanyCandidatesSubpage` yang memanggil endpoint signed URL ketika `attachments.portfolioFileName` / `attachments.certificateFileName` tersedia dari backend.
