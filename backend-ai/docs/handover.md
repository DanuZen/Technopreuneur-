# Serah Terima Layanan AI (CareerMatch AI)

Dokumen ini untuk backend API. Layanan AI hanya dipanggil oleh backend API, tidak pernah langsung dari browser.

Entry point layanan: `app/main.py`. Jalankan dengan `uvicorn app.main:app --port 8000`.

## 1. Ringkasan endpoint

| Endpoint | Metode | Fungsi | Kuota Gemini |
|---|---|---|---|
| `/health` | GET | Cek layanan hidup (publik, tanpa token) | Tidak |
| `/internal/v1/cv/analyze` | POST | Skor ATS, dimensi publik, saran, embedding, teks tersanitasi | Ya (1 generasi + 1 embedding) |
| `/internal/v1/match/stage2` | POST | Skor kecocokan, alasan terkutip, missing skills | Tidak (lokal) |
| `/internal/v1/chat` | POST | Jawaban pertanyaan dari hasil evaluasi | Tidak (aturan) |
| `/internal/v1/cv/ats-check` | POST | Hanya skor ATS (pengujian) | Tidak |
| `/internal/v1/cv/advice` | POST | Skor ATS dan saran (pengujian) | Ya |

Gunakan `analyze`, `stage2`, dan `chat` untuk integrasi. `ats-check` dan `advice` hanya untuk pengujian.

## 2. Autentikasi

Semua endpoint `/internal/v1/...` wajib header:

```
X-Internal-Token: <token dari tim AI>
```

- Token diberikan lewat kanal aman, bukan chat umum atau repository.
- Jangan simpan token di URL, log, atau kode yang di-commit.
- Jika token bocor, beri tahu tim AI dan ganti token.

Tanpa token, atau dengan token salah: `401 {"detail":"unauthorized"}`.
Jika token belum dikonfigurasi di server: `503`.

## 3. `analyze`

Request (multipart):
- `file` (wajib): PDF berbasis teks atau DOCX, maksimal 5 MB
- `jd_keywords` (opsional): kata kunci dipisah koma

Respons 200: lihat `docs/contract/examples/analyze_response.json`.

| Field | Isi |
|---|---|
| `ats` | Hasil penilaian ATS: skor, dimensi internal, issue, flags |
| `public_dimensions` | Lima dimensi untuk ditampilkan, dengan `label` dari server |
| `advice` | Saran perbaikan, atau `null` |
| `advice_status` | `ok`, `quota_exhausted`, atau `unavailable` |
| `advice_source` | `gemini`, `rules`, atau `unavailable` |
| `advice_message` | Pesan untuk ditampilkan jika saran tidak tersedia |
| `matches_status` | `ready_vector` atau `unavailable` (lihat bagian 6) |
| `cv_embedding` | 1536 nilai jika `ready_vector`, kosong jika tidak |
| `sanitized_text` | Teks CV yang sudah disanitasi (lihat aturan di bagian 7) |

Aturan penting:
- File yang valid selalu menghasilkan 200, meskipun saran atau embedding gagal.
- `advice_status: ok` dengan `advice_source: rules` berarti saran tersedia, tetapi bukan dari AI. Tampilkan label sesuai `advice_source`, bukan `advice_status` saja.
- Kuota saran habis bukan HTTP error. Periksa `advice_status == "quota_exhausted"`.

## 4. `stage2`

Request (JSON):

```json
{
  "sanitized_text": "teks CV dari analyze",
  "candidates": [
    {"job_id": "42", "title": "...", "description": "...", "skills": ["..."]}
  ]
}
```

Batas: maksimal 5 kandidat, `sanitized_text` maksimal 30.000 karakter, `description` maksimal 20.000 karakter.

Respons 200: lihat `docs/contract/examples/stage2_response.json`.

| Field | Isi |
|---|---|
| `job_id` | Sama dengan input |
| `match_score` | 0 sampai 100, hanya dari skill yang tertulis di CV |
| `verdict` | `sangat_cocok` (85 ke atas), `cocok` (70 ke atas), `cukup` (55 ke atas), `kurang_cocok` |
| `reasons` | Alasan dengan `evidence` berupa kutipan yang benar-benar ada di CV |
| `missing_skills` | Skill lowongan yang tidak ada di CV |
| `verified` | `true` jika setiap skill yang cocok punya kutipan |

Lowongan tanpa skill yang dikenali mendapat `match_score: 0`, `verdict: kurang_cocok`, dan `reasons` kosong. Tampilkan sebagai "data lowongan kurang", bukan "tidak cocok".

## 5. `chat`

Chatbot ini tidak memakai LLM. Jawabannya berasal dari daftar tetap di server, sehingga teks bebas dari klien tidak pernah dikembalikan.

Request (JSON):

```json
{
  "question": "apa yang harus diperbaiki?",
  "context": {
    "issue_codes": ["LOW_METRIC_USAGE", "EMAIL_MISSING"],
    "dimensions": [
      {"key": "structure", "score": 100, "available": true},
      {"key": "language", "score": null, "available": false},
      {"key": "impact", "score": 20, "available": true},
      {"key": "skill_relevance", "score": null, "available": false},
      {"key": "profile_completeness", "score": 100, "available": true}
    ]
  }
}
```

Aturan kontrak:
- `issue_codes` hanya menerima kode tetap (misalnya `LOW_METRIC_USAGE`). Teks bebas ditolak dengan `422`. Maksimal 10.
- `dimensions` harus berisi tepat lima item dengan `key` unik. Label dan alasan dari klien diabaikan; label diambil dari server.
- `question` maksimal 500 karakter.
- Teks CV asli tidak termasuk dalam kontrak ini.

Respons 200:

```json
{"answer": "Saran perbaikan dari hasil evaluasi:\n- Tambahkan angka atau hasil terukur pada poin pengalaman.", "source": "rules"}
```

Pertanyaan di luar cakupan, berisi instruksi untuk mengubah perilaku, atau menanyakan data pribadi ditolak dengan kalimat tetap. Jawaban tidak pernah memuat teks pertanyaan.

Pertanyaan tidak dicatat ke log. Backend API juga sebaiknya tidak mencatat isinya, dan membatasi jumlah pertanyaan per evaluasi.

## 6. Aturan `matches_status` dan `cv_embedding`

`matches_status` menyatakan apakah pencocokan lowongan bisa dijalankan.

| Nilai | Ditetapkan oleh | Arti | Yang dilakukan backend API |
|---|---|---|---|
| `ready_vector` | `analyze` | Embedding CV berhasil (1536 nilai) | Boleh menjalankan tahap 1 pgvector, lalu `stage2` |
| `ready_local` | Backend API | Embedding tidak tersedia, tapi pencocokan lokal bisa dijalankan | Panggil `stage2` saja, dan tampilkan label "dicocokkan dengan kata kunci" |
| `unavailable` | `analyze` | Embedding gagal, dan belum ada pencocokan lokal | Tampilkan "pencocokan belum tersedia" |

Aturan yang ditegakkan layanan AI:
- `ready_vector` selalu disertai tepat 1536 nilai.
- `unavailable` selalu disertai `cv_embedding` kosong.
- Layanan AI tidak pernah mengirim `ready_local`. Nilai itu ditetapkan backend API.

Backend API tidak boleh menjalankan pencarian vektor saat `matches_status` bukan `ready_vector`.

## 7. Teks yang disanitasi

`sanitized_text` dipakai hanya di permintaan yang sama, misalnya dikirim ke `stage2`.

- Jangan disimpan di database.
- Jangan dicatat di log.
- Teks ini masih memuat nama, email, dan telepon. Sanitasi hanya menghapus baris berlabel data demografis, seperti "Tanggal Lahir: ...".

Layanan AI tidak menyimpan CV. Penyimpanan hasil dan riwayat adalah tanggung jawab backend API.

## 8. Kode error

Layanan AI mengembalikan format FastAPI `{"detail": "..."}`. Backend API memetakannya ke format publik.

| HTTP | Arti | Tindakan backend API |
|---|---|---|
| 400 | File kosong | Tampilkan "file kosong" |
| 401 | Token salah atau tidak ada | Periksa konfigurasi token, jangan tampilkan ke pengguna |
| 413 | File lebih dari 5 MB | Tampilkan batas ukuran |
| 415 | Format tidak didukung | Tampilkan "gunakan PDF atau DOCX" |
| 422 | File rusak, atau data request tidak valid | Tampilkan "file tidak bisa dibaca" |
| 503 | Token belum dikonfigurasi di server | Beri tahu tim AI, bukan pengguna |

Perhatikan: embedding yang gagal tidak lagi menghasilkan 503. Respons tetap 200 dengan `matches_status: unavailable`.

## 9. Batasan yang diketahui

- Skor pencocokan bergantung pada kamus skill (`app/resources/skills.yaml`). Skill yang tidak ada di kamus tidak pernah terdeteksi.
- Hanya PDF berbasis teks dan DOCX yang didukung. PDF scan ditolak.
- Teks di dalam text box DOCX belum terbaca.
- Sanitasi hanya menghapus baris berlabel. Kalimat bebas belum disaring.
- Sumber lowongan belum ditentukan. Data lowongan dikirim oleh backend API.
- Chatbot berbasis aturan. Jawabannya terbatas pada kategori yang sudah didefinisikan.

## 10. Berkas acuan

- `docs/contract/examples/`: contoh request dan respons untuk `analyze`, `stage2`, dan `chat`
- `app/contract/schemas.py`: sumber kebenaran bentuk respons
- `tests/test_contract.py`: tes yang memastikan contoh sesuai skema

## 11. Status

| Bagian | Status |
|---|---|
| Analisis CV (ATS, dimensi publik, saran, embedding, sanitasi) | Berjalan |
| Saran dengan fallback (Gemini, aturan, kosong) | Berjalan |
| Pencocokan lokal (`stage2`) | Berjalan |
| Chatbot berbasis aturan (`chat`) | Berjalan |
| Sumber lowongan | Belum diputuskan |
| Tabel `jobs` dan pgvector | Menunggu skema dan dimensi |
| `.env` bersama, billing Gemini, `LLM_ALLOW_MOCK` untuk hari H | Menunggu keputusan tim |