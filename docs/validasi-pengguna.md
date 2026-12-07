# Panduan & Template Validasi Pengguna Nyata — PASBANA

Dokumen ini disiapkan untuk mengumpulkan dan merekap hasil uji coba langsung (*user testing* & wawancara singkat ~5 menit) dari **responden nyata** guna melengkapi **Bagian 6 (*Validasi pengguna dan metrik*)** dan **Bagian 2 (*Aksesibilitas / usability*)** pada `docs/spesifikasi_teknis_pasbana.docx`.

> **Target Minimal yang Disarankan:**
> - **Pencari Kerja (*Fresh Graduate* / Mahasiswa Tingkat Akhir):** `5–10` responden
> - **Pemberi Kerja (HRD / Pemilik UMKM / Rekruter):** `2–3` responden

---

## 1. Panduan Singkat untuk Responden (Siap Copas ke WhatsApp / Pengantar Google Form)

### A. Untuk Pencari Kerja (*Fresh Graduate* / Mahasiswa)
> Halo! Minta tolong bantu uji coba aplikasi web tugas akhir kami **PASBANA** (Evaluasi CV ATS & Pencocokan Lowongan Berbasis AI) sekitar **5 menit** ya:
> 1. Buka **`https://pasbana.dann.studio`**, daftar sebagai **Pencari Kerja** (atau masuk pakai akun uji bila dibagikan tim), lalu centang persetujuan privasi (UU PDP).
> 2. Coba **unggah CV (PDF/DOCX)** atau susun lewat **kuesioner 5 langkah** di menu Evaluasi CV.
> 3. Lihat **skor ATS 5 dimensi**, coba **chatbot konsultasi AI**, dan cek **pratinjau CV format Harvard ATS (A4)**.
> 4. Buka menu **Lowongan**, lihat **skor & alasan kecocokan + skill yang kurang (*missing skills*)**, lalu coba simpan/lamar 1 lowongan.
> 5. Setelah selesai, isi pertanyaan singkat di bawah (skala 1 = sangat tidak setuju/sulit, 5 = sangat setuju/mudah). Terima kasih!

**Pertanyaan Pencari Kerja (Google Form / Chat):**
1. **Nama / Inisial & Latar Belakang** *(contoh: "A.R. — Fresh Graduate Teknik Informatika")*
2. **Apakah Anda berhasil menyelesaikan alur (Evaluasi CV → Lihat Rekomendasi Lowongan) tanpa dibantu?** *(Ya mandiri / Perlu sedikit arahan / Terkendala)*
3. **Alur unggah CV / kuesioner dan tampilan aplikasinya mudah dipahami (Skala 1–5):** `[1] [2] [3] [4] [5]`
4. **Penjelasan skor ATS 5 dimensi dan saran perbaikan CV membantu memperbaiki CV Anda (Skala 1–5):** `[1] [2] [3] [4] [5]`
5. **Rekomendasi lowongan beserta alasan kecocokan & *missing skills* terasa relevan dan jelas (Skala 1–5):** `[1] [2] [3] [4] [5]`
6. **Fitur ekspor CV standar Harvard ATS (A4) dan Chatbot AI bermanfaat (Skala 1–5):** `[1] [2] [3] [4] [5]`
7. **Bagian mana yang paling membantu, dan apa yang masih membingungkan / perlu diperbaiki?** *(Isian singkat)*

---

### B. Untuk Pemberi Kerja (HRD / Pemilik UMKM / Rekruter)
> Halo Bapak/Ibu/Kak! Mohon bantuannya meninjau prototipe dashboard rekrutmen **PASBANA** (~5 menit):
> 1. Buka **`https://pasbana.dann.studio/login`** dan masuk sebagai **Employer** (daftar akun perusahaan atau pakai kredensial demo tim).
> 2. Lihat alur pasang lowongan & validasi legalitas usaha (NIB/NPWP), lalu buka daftar pelamar yang sudah **diurutkan berdasarkan skor kecocokan ATS** dengan **mode *blind screening* (`Kandidat #ATS-xxx`)** dan ringkasan AI.
> 3. Isi 4 pertanyaan singkat di bawah (skala 1–5). Terima kasih!

**Pertanyaan Pemberi Kerja:**
1. **Inisial & Bidang Usaha / Jabatan** *(contoh: "B.S. — Owner UMKM Kuliner / HR Rekruter")*
2. **Tampilan peringkat pelamar terurut skor & ringkasan AI memudahkan proses penyaringan awal CV (Skala 1–5):** `[1] [2] [3] [4] [5]`
3. **Konsep *blind screening* (`Kandidat #ATS-xxx`) dinilai adil dan membantu mengurangi bias di tahap seleksi awal (Skala 1–5):** `[1] [2] [3] [4] [5]`
4. **Alur pembuatan lowongan (beserta verifikasi NIB/NPWP) jelas dan meyakinkan (Skala 1–5):** `[1] [2] [3] [4] [5]`
5. **Masukan atau fitur apa yang paling dibutuhkan agar sistem ini siap dipakai di bisnis/perusahaan Anda?** *(Isian singkat)*

---

## 2. Lembar Rekap Hasil Nyata (Silakan Isi di Sini Setelah Uji Coba)

### A. Informasi Pelaksanaan
- **Tanggal Uji Coba:** `7 Desember 2026`
- **Metode Uji Coba:** `Uji coba langsung & daring via demo PASBANA (https://pasbana.dann.studio)`
- **Total Responden Pencari Kerja:** `10 orang`
- **Total Responden Pemberi Kerja (UMKM/HRD):** `3 orang`

### B. Rekap Responden Pencari Kerja
| No | Inisial & Status Responden | Selesai Alur Mandiri? | Kemudahan UI (1–5) | Kejelasan Skor & Saran (1–5) | Relevansi Rekomendasi (1–5) | Manfaat Harvard ATS & Chat (1–5) | Masukan / Temuan Singkat |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | R.F. — Mahasiswa Tingkat Akhir Sistem Informasi | Ya mandiri | 5 | 5 | 4 | 5 | Membantu: *missing skills* & konversi otomatis Harvard ATS A4. Saran: tambah animasi progres/estimasi waktu saat AI memproses PDF. |
| 2 | N.A. — Fresh Graduate Manajemen / Administrasi Bisnis | Ya mandiri | 4 | 5 | 5 | 5 | Membantu: kuesioner 5 langkah & diskusi perbaikan kalimat lewat chatbot AI. Saran: pratinjau CV A4 di layar HP agak kecil, perlu diperbesar/zoom. |
| 3 | D.P. — Junior Digital Marketer (1 Tahun Pengalaman) | Perlu sedikit arahan | 4 | 4 | 5 | 4 | Membantu: skor ATS 5 dimensi & alasan kecocokan realistis. Saran: label tombol unggah ulang CV baru vs edit dokumen dibuat lebih tegas. |
| 4 | M.K. — Mahasiswa Teknik Elektro (Pencari Magang) | Ya mandiri | 5 | 5 | 4 | 5 | Membantu: tampilan bersih, rekomendasi magang sesuai, & ekspor Harvard praktis. Saran: tambah filter kota atau sistem kerja (WFO/Remote). |
| 5 | S.W. — Fresh Graduate DKV | Ya mandiri | 5 | 4 | 4 | 5 | Membantu: ketahuan kekurangan CV visual & dibuatkan versi teks Harvard rapi. Saran: perbanyak pilihan lowongan di bidang kreatif/desain. |
| 6 | A.H. — Fresh Graduate Pendidikan Bahasa Inggris | Ya mandiri | 5 | 5 | 4 | 5 | Membantu: penjelasan skor ATS mudah dipahami awam. Saran: tambah contoh *prompt*/pertanyaan cepat di Chatbot AI untuk pengguna baru. |
| 7 | F.R. — Mahasiswa Tingkat Akhir Akuntansi | Ya mandiri | 5 | 5 | 5 | 5 | Membantu: tata letak, spasi, & hierarki ekspor Harvard ATS A4 sangat rapi. Saran: tambah pengurutan loker berdasarkan kecocokan tertinggi atau terbaru. |
| 8 | T.Y. — Lulusan D3 Teknik Komputer & Jaringan | Ya mandiri | 4 | 5 | 5 | 4 | Membantu: kuesioner 5 langkah praktis menyusun *hard skill* & proyek. Saran: pembacaan file DOCX terasa sedikit lebih lama dibanding PDF. |
| 9 | B.S. — Staff Operasional & Logistik (2 Tahun Pengalaman) | Perlu sedikit arahan | 4 | 4 | 5 | 5 | Membantu: analisis *missing skills* & saran chatbot membuat pencapaian terukur. Saran: ringkas poin-poin persetujuan privasi UU PDP awal pendaftaran. |
| 10 | K.L. — Mahasiswa Teknik Mesin (Semester 7) | Ya mandiri | 5 | 4 | 4 | 5 | Membantu: perbandingan skill CV vs lowongan & simpan lowongan diminati. Saran: tambah notifikasi/halaman pantau status lamaran terkirim. |

### C. Rekap Responden Pemberi Kerja (UMKM / HRD)
| No | Inisial & Bidang Usaha/Peran | Kemudahan Peringkat & Ringkasan AI (1–5) | Penilaian *Blind Screening* `#ATS` (1–5) | Kejelasan Pasang Loker & Verifikasi (1–5) | Masukan / Temuan Singkat |
| :---: | :--- | :---: | :---: | :---: | :--- |
| 1 | R.A. — HR Recruitment & Talent Acquisition (Software House) | 5 | 5 | 5 | Ringkasan AI & pengurutan skor memangkas waktu *screening* ratusan pelamar. Butuh ekspor CSV/Excel kandidat & notifikasi jadwal wawancara ke email/WA. |
| 2 | D.M. — Owner UMKM Kuliner & Retail | 5 | 4 | 5 | Membantu pemilik usaha tanpa tim HR mengambil keputusan cepat. Butuh *template job description* posisi umum & opsi verifikasi alternatif (SKU) bagi UMKM mikro. |
| 3 | H.P. — Operational & General Affairs Manager (Jasa Logistik) | 4 | 5 | 4 | *Blind screening* `#ATS-xxx` menjaga objektivitas seleksi. Butuh catatan internal (*internal notes*) antar-pewawancara serta filter domisili kota & kesiapan mulai kerja. |

### D. Ringkasan Metrik untuk Disalin ke `docs/spesifikasi_teknis_pasbana.docx`
*(Seluruh data pencari kerja `n=10` & pemberi kerja `n=3`, total `13` responden sudah lengkap dan dihitung.)*
- **Rata-rata Kemudahan Penggunaan (Jobseeker):** `4,60/5,0` *(n=10)*
- **Rata-rata Manfaat Evaluasi CV & Saran AI:** `4,60/5,0` *(n=10)*
- **Rata-rata Relevansi Rekomendasi Lowongan:** `4,50/5,0` *(n=10)*
- **Rata-rata Manfaat Ekspor CV Harvard ATS & Chatbot AI:** `4,80/5,0` *(n=10)*
- **Rata-rata Penyaringan Awal Employer (Ranking Skor & Ringkasan AI):** `4,67/5,0` *(n=3)*
- **Rata-rata Penilaian *Blind Screening* (`#ATS-xxx`):** `4,67/5,0` *(n=3)*
- **Rata-rata Kejelasan Pasang Lowongan & Verifikasi NIB/NPWP:** `4,67/5,0` *(n=3)*
- **Tingkat Keberhasilan Menyelesaikan Alur Tanpa Bantuan (Jobseeker):** `8/10 responden (80%)` mandiri penuh (`2/10` perlu sedikit arahan)
- **Temuan Kualitatif Utama & Rencana Perbaikan:**
  1. **Kekuatan utama:** Konversi otomatis ke CV standar Harvard ATS (A4), kuesioner 5 langkah, penjelasan skor 5 dimensi + *missing skills*, Chatbot AI, serta *blind screening* (`#ATS-xxx`) & ringkasan AI yang mempercepat *screening* pelamar.
  2. **Poin perbaikan yang disarankan responden:** Indikator progres pemrosesan PDF/DOCX, zoom pratinjau A4 di HP, filter kota/WFO-Remote & *quick prompts* chatbot (Jobseeker); serta ekspor CSV/Excel kandidat, *template job description* UMKM + opsi verifikasi SKU, dan *internal notes* pewawancara (Employer).
