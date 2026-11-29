import type { Metadata } from "next";
import Link from "next/link";
import { FileCheck2, ShieldAlert, Scale, Users, ArrowLeft, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan Layanan | Pasbana AI",
  description:
    "Syarat dan ketentuan penggunaan platform Pasbana AI untuk pencari kerja, mitra perusahaan, dan hak privasi pengguna.",
};

const TERMS_SECTIONS = [
  {
    icon: FileCheck2,
    title: "1. Sifat Layanan & Estimasi Penilaian ATS",
    body: "Pasbana AI menyediakan layanan evaluasi kesiapan CV (PDF/DOCX berbasis teks dan penyusunan kuesioner Harvard ATS) serta pencocokan lowongan secara gratis untuk mahasiswa dan pencari kerja. Skor dan saran AI bersifat pendampingan objektif (estimator), bukan keputusan rekrutmen otomatis oleh pihak ketiga.",
  },
  {
    icon: Users,
    title: "2. Kewajiban Pengguna & Keaslian Data",
    body: "Pencari kerja wajib mengunggah berkas CV atau mengisi data riwayat pengalaman secara jujur tanpa memalsukan kualifikasi. Mitra perusahaan wajib menyertakan informasi legalitas usaha (NIB & NPWP) yang sah untuk diaudit Administrator serta dilarang mempublikasikan lowongan fiktif, penipuan, atau diskriminatif.",
  },
  {
    icon: Scale,
    title: "3. Kepatuhan Anti-Bias & Larangan Penyalahgunaan",
    body: "Pengguna dilarang menyisipkan instruksi manipulasi (prompt injection), mengunggah file rusak/scan non-teks secara berulang, atau melakukan penyalahgunaan endpoint API di luar antarmuka resmi Pasbana AI.",
  },
  {
    icon: ShieldAlert,
    title: "4. Perubahan Ketentuan & Penghentian Akun",
    body: "Tim Pasbana AI dapat memperbarui ketentuan ini demi menjaga kepatuhan hukum dan keamanan ekosistem. Pengguna berhak menghentikan penggunaan dan menghapus seluruh akun serta dokumen CV secara permanen kapan saja melalui menu Privasi & CV.",
  },
];

export default function TermsPage() {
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
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0f2c56] text-white text-[11px] font-bold uppercase tracking-wider">
            <Scale className="w-3.5 h-3.5" />
            <span>Ketentuan Penggunaan Platform</span>
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0f2c56]">
            Syarat &amp; Ketentuan Pasbana AI
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-2xl">
            Dengan mendaftar akun atau mengunggah dokumen CV di Pasbana AI, Anda menyetujui ketentuan operasional berikut yang disusun untuk melindungi hak kandidat maupun mitra perusahaan.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {TERMS_SECTIONS.map((sec) => {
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
            <ShieldCheck className="w-4 h-4 text-[#ce2731]" />
            <span>Perlindungan Data Pribadi UU PDP No. 27/2022</span>
          </p>
          <p className="text-xs text-slate-600">
            Baca rincian mengenai sanitasi data sensitif, retensi berkas, dan penghapusan akun permanen.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            href="/privacy"
            className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:border-[#0f2c56] text-[#0f2c56] text-xs font-bold transition-colors"
          >
            Kebijakan Privasi
          </Link>
          <Link
            href="/register"
            className="px-4 py-2.5 rounded-xl bg-[#ce2731] hover:bg-[#0f2c56] text-white text-xs font-bold transition-colors"
          >
            Daftar Akun Gratis
          </Link>
        </div>
      </div>
    </div>
  );
}
