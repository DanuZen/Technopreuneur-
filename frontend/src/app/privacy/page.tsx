import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, Lock, EyeOff, Trash2, ArrowLeft, FileText } from "lucide-react";

export const metadata: Metadata = {
  title: "Kebijakan Privasi & UU PDP | Pasbana AI",
  description:
    "Kebijakan privasi, perlindungan data pribadi (UU PDP No. 27/2022), sanitasi PII, dan hak penghapusan data permanen pada platform Pasbana AI.",
};

const PRIVACY_SECTIONS = [
  {
    icon: ShieldCheck,
    title: "1. Dasar Hukum & Ruang Lingkup Pemrosesan",
    body: "Pasbana AI memproses data pribadi kandidat dan mitra perusahaan sesuai Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP). Data hanya digunakan secara terbatas untuk evaluasi kesiapan CV berstandar ATS, konsultasi perbaikan karir, dan pencocokan lowongan kerja relevan.",
  },
  {
    icon: EyeOff,
    title: "2. Sanitasi Data Sensitif (PII Masking) & Blind Screening",
    body: "Sebelum teks dokumen CV diproses oleh model AI maupun ditampilkan kepada mitra perusahaan, sistem secara otomatis menyaring atribut demografis sensitif (seperti tanggal lahir, usia, agama, suku, jenis kelamin, status pernikahan, serta foto diri). Mitra perusahaan menerima kode kandidat teranonimisasi (#ATS) untuk memastikan seleksi objektif berbasis kompetensi.",
  },
  {
    icon: Lock,
    title: "3. Penyimpanan, Keamanan & Masa Retensi",
    body: "Berkas CV dan hasil analisis disimpan menggunakan autentikasi token terenkripsi. Sesuai standar tata kelola platform, masa retensi default data CV tidak aktif ditetapkan selama 90 hari (atau sesuai konfigurasi retensi aktif platform) sebelum dibersihkan secara berkala.",
  },
  {
    icon: Trash2,
    title: "4. Hak Subjek Data & Penghapusan Permanen",
    body: "Anda memiliki hak penuh untuk mengakses, memperbarui, maupun menghapus berkas CV tertentu atau seluruh akun beserta riwayat lamaran kapan saja melalui tab Privasi & CV pada popup profil akun Anda (menghubungi penghapusan permanen di server dan penyimpanan lokal).",
  },
];

export default function PrivacyPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-24 pb-16 space-y-8 text-[#0f2c56]">
      <div className="space-y-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0f2c56] hover:text-[#ce2731] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Beranda</span>
        </Link>

        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ce2731] text-white text-[11px] font-bold uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Kepatuhan UU PDP No. 27/2022</span>
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0f2c56]">
            Kebijakan Privasi Pasbana AI
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-2xl">
            Pembaruan terakhir: 29 November 2026 · Dokumen ini menjelaskan bagaimana Pasbana AI mengumpulkan, mensanitasi, melindungi, dan memberi kendali penuh atas data profil maupun berkas CV Anda.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {PRIVACY_SECTIONS.map((sec) => {
          const Icon = sec.icon;
          return (
            <section
              key={sec.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-2.5 shadow-2xs"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#0f2c56] text-white flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <h2 className="text-sm sm:text-base font-extrabold text-[#0f2c56]">
                  {sec.title}
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {sec.body}
              </p>
            </section>
          );
        })}
      </div>

      <div className="rounded-2xl bg-[#edf2f9] border border-slate-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs sm:text-sm font-extrabold text-[#0f2c56] flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-[#ce2731]" />
            <span>Pelajari juga ketentuan penggunaan layanan kami</span>
          </p>
          <p className="text-xs text-slate-600">
            Seluruh layanan evaluasi CV dan pencocokan lowongan kerja di Pasbana AI gratis bagi pencari kerja.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            href="/terms"
            className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:border-[#0f2c56] text-[#0f2c56] text-xs font-bold transition-colors"
          >
            Syarat &amp; Ketentuan
          </Link>
          <Link
            href="/evaluate"
            className="px-4 py-2.5 rounded-xl bg-[#0f2c56] hover:bg-[#ce2731] text-white text-xs font-bold transition-colors"
          >
            Evaluasi CV Sekarang
          </Link>
        </div>
      </div>
    </div>
  );
}
