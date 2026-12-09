"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Briefcase,
  Building2,
  MapPin,
  FileCheck,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { api } from "@/lib/api";
import { CVAnalysisResult, JobItem } from "@/types";
import { DashboardPageHeading } from "@/components/dashboard/dashboard-page-heading";

interface ApplyJobViewProps {
  jobId: string;
}

export function ApplyJobView({ jobId }: ApplyJobViewProps) {
  const [job, setJob] = useState<JobItem | null>(null);
  const [loadingJob, setLoadingJob] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [hasOwnCv, setHasOwnCv] = useState(false);
  const [analysis, setAnalysis] = useState<CVAnalysisResult | null>(null);
  const [applicantName, setApplicantName] = useState("");
  const [applicantEmail, setApplicantEmail] = useState("");
  const [coverNote, setCoverNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    const user = api.getSessionUser();
    const currentAnalysis = api.getCurrentAnalysis();

    if (currentAnalysis) {
      setAnalysis(currentAnalysis);
      setHasOwnCv(true);
    }

    if (user) {
      setApplicantName(user.name || currentAnalysis?.profile?.fullName || "");
      setApplicantEmail(user.email || currentAnalysis?.profile?.contactEmail || "");
    }

    if (user?.role === "jobseeker") {
      api
        .syncMyCVs()
        .then((list) => {
          const latest = api.getCurrentAnalysis() || list[0] || null;
          if (latest) {
            setAnalysis(latest);
            setHasOwnCv(true);
            setApplicantName((prev) => prev || user.name || latest.profile?.fullName || "");
            setApplicantEmail((prev) => prev || user.email || latest.profile?.contactEmail || "");
          }
        })
        .catch(() => {});
    }

    const loadJob = async () => {
      try {
        if (user?.role === "jobseeker") {
          const recommended = await api.getRecommendedJobs().catch(() => []);
          const foundRec = recommended.find((j) => j.id === jobId);
          if (foundRec) {
            setJob(foundRec);
            return;
          }
        }
        const allJobs = await api.getJobs();
        const foundAll = allJobs.find((j) => j.id === jobId);
        if (foundAll) {
          setJob(foundAll);
          return;
        }
        setLoadError("Lowongan tidak ditemukan atau sudah tidak aktif.");
      } catch {
        setLoadError("Gagal memuat detail lowongan dari server.");
      } finally {
        setLoadingJob(false);
      }
    };

    loadJob();
  }, [jobId]);

  const showMatchScore = hasOwnCv && typeof job?.matchScore === "number";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!job) return;
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      await api.applyJob(job.id, coverNote.trim() || undefined);
      setIsSubmitted(true);
    } catch (err) {
      const status = (err as Error & { status?: number })?.status;
      if (status && status >= 400 && status < 500) {
        setSubmitError(
          err instanceof Error ? err.message : "Gagal mengirim lamaran."
        );
      } else {
        setSubmitError(
          "Layanan backend tidak terjangkau. Pastikan koneksi aktif lalu coba lagi."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loadingJob) {
    return (
      <main className="h-full min-h-0 flex items-center justify-center gap-2 text-sm font-bold text-[#0f2c56] px-4 py-12">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>Memuat detail lowongan...</span>
      </main>
    );
  }

  if (loadError || !job) {
    return (
      <main className="h-full min-h-0 overflow-y-auto px-3.5 sm:px-6 pt-1 sm:pt-1.5 pb-6 space-y-5">
        <DashboardPageHeading
          badge="Lamaran Kerja"
          titleLine1="Detail posisi"
          titleLine2Prefix="yang dipilih"
          titleHighlight="tidak tersedia"
        />
        <div className="max-w-3xl bg-white border border-slate-200 rounded-[24px] p-8 text-center space-y-3">
          <AlertCircle className="w-10 h-10 text-[#ce2731] mx-auto" aria-hidden="true" />
          <h2 className="text-lg font-extrabold text-[#0f2c56]">
            {loadError || "Lowongan tidak tersedia"}
          </h2>
          <Link
            href="/user/dashboard/lowongan"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0f2c56] hover:bg-[#ce2731] text-white text-xs font-bold transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Lowongan Cocok</span>
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="h-full min-h-0 overflow-y-auto px-3.5 sm:px-6 pt-1 sm:pt-1.5 pb-6 space-y-4 sm:space-y-5">
      <DashboardPageHeading
        badge="Lamaran Cepat Pasbana"
        titleLine1="Kirim lamaran"
        titleLine2Prefix="posisi"
        titleHighlight="pilihan Anda"
        rightSlot={
          <div className="flex items-center gap-2">
            <Link
              href="/user/dashboard/lowongan"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-[#0f2c56] text-xs font-bold text-[#0f2c56] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Kembali ke Lowongan Cocok</span>
            </Link>
            <Link
              href="/jobs"
              className="hidden sm:inline-flex items-center px-3.5 py-2 rounded-xl bg-[#edf2f9] hover:bg-[#0f2c56] text-[#0f2c56] hover:text-white text-xs font-bold transition-colors"
            >
              Portal Semua Lowongan
            </Link>
          </div>
        }
      />

      <div className="max-w-3xl space-y-4">
        {/* Job Summary Banner */}
        <section className="p-5 sm:p-6 rounded-[24px] bg-[#0f2c56] text-white space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1.5">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#ce2731] text-white text-[10px] font-bold uppercase tracking-wider">
                Lamaran Cepat Pasbana
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                {job.title}
              </h2>
              <div className="flex flex-wrap items-center gap-3 text-xs text-white/85">
                <span className="flex items-center gap-1 font-semibold text-white">
                  <Building2 className="w-3.5 h-3.5 text-white/80" aria-hidden="true" />
                  {job.companyName}
                </span>
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-white/80" aria-hidden="true" />
                  {job.location}
                </span>
                <span className="capitalize px-2.5 py-0.5 rounded-full bg-white/15 text-white text-[10px] font-mono font-bold">
                  {job.workType}
                </span>
              </div>
            </div>

            {showMatchScore && (
              <div className="px-4 py-2.5 rounded-2xl bg-white text-[#0f2c56] text-left sm:text-right shrink-0">
                <span className="text-xl font-black font-mono text-[#ce2731]">
                  {job.matchScore}%
                </span>
                <p className="text-[10px] uppercase font-mono font-bold text-slate-500">
                  Kesesuaian AI
                </p>
              </div>
            )}
          </div>
        </section>

        {isSubmitted ? (
          <section className="bg-white border border-slate-200 p-8 rounded-[24px] text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full bg-[#0f2c56] text-white flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
            </div>
            <h3 className="text-xl font-extrabold text-[#0f2c56]">
              Lamaran Anda Berhasil Terkirim
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
              Data profil terstruktur dan ringkasan kualifikasi ATS Anda telah diteruskan ke panel Seleksi Kandidat {job.companyName} dalam mode blind screening.
            </p>
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/user/dashboard/lowongan"
                className="px-6 py-2.5 bg-[#0f2c56] hover:bg-[#ce2731] text-white text-xs font-bold rounded-xl transition-colors"
              >
                Kembali ke Lowongan Cocok
              </Link>
              <Link
                href="/jobs"
                className="px-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-[#0f2c56] text-xs font-bold rounded-xl transition-colors"
              >
                Cari Lowongan Lain
              </Link>
            </div>
          </section>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="bg-white border border-slate-200 p-5 sm:p-7 rounded-[24px] space-y-4"
          >
            {analysis ? (
              <div className="p-3.5 rounded-2xl bg-[#edf2f9] text-[#0f2c56] flex items-start gap-3">
                <FileCheck className="w-5 h-5 text-[#0f2c56] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="text-xs space-y-0.5">
                  <p className="font-extrabold">Resume Digital ATS Terverifikasi</p>
                  <p className="text-slate-600">
                    Profil evaluasi Skor ATS ({analysis.overallScore}/100) akan dilampirkan otomatis ke rekruter dalam format blind screening.
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-2xl bg-[#edf2f9] text-[#0f2c56] flex items-start gap-3">
                <Briefcase className="w-5 h-5 text-[#ce2731] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="text-xs space-y-1">
                  <p className="font-extrabold">Optimalkan Peluang Anda</p>
                  <p className="text-slate-600">
                    Anda belum mengevaluasi CV di akun ini. Lakukan evaluasi CV agar perusahaan menerima skor dan profil ATS lengkap Anda.
                  </p>
                  <Link
                    href="/user/dashboard/evaluasi"
                    className="text-[#ce2731] font-bold hover:underline inline-block"
                  >
                    Evaluasi CV Sekarang
                  </Link>
                </div>
              </div>
            )}

            {submitError && (
              <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-[#ce2731] text-xs font-bold flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <p>{submitError}</p>
              </div>
            )}

            <div>
              <label
                htmlFor="apply-name"
                className="block text-xs font-bold text-[#0f2c56] uppercase tracking-wider mb-1.5"
              >
                Nama Lengkap Pelamar
              </label>
              <input
                id="apply-name"
                type="text"
                required
                value={applicantName}
                onChange={(e) => setApplicantName(e.target.value)}
                placeholder="Contoh: Wira Fikri Ramadanu"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-[#0f2c56] focus:outline-none focus:border-[#0f2c56]"
              />
            </div>

            <div>
              <label
                htmlFor="apply-email"
                className="block text-xs font-bold text-[#0f2c56] uppercase tracking-wider mb-1.5"
              >
                Alamat Email Aktif
              </label>
              <input
                id="apply-email"
                type="email"
                required
                value={applicantEmail}
                onChange={(e) => setApplicantEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-[#0f2c56] focus:outline-none focus:border-[#0f2c56]"
              />
            </div>

            <div>
              <label
                htmlFor="apply-notes"
                className="block text-xs font-bold text-[#0f2c56] uppercase tracking-wider mb-1.5"
              >
                Catatan Pengantar Singkat (Opsional)
              </label>
              <textarea
                id="apply-notes"
                rows={3}
                value={coverNote}
                onChange={(e) => setCoverNote(e.target.value)}
                placeholder="Jelaskan secara ringkas motivasi atau proyek terkait yang relevan dengan posisi ini..."
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-[#0f2c56] focus:outline-none focus:border-[#0f2c56] resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 bg-[#0f2c56] hover:bg-[#ce2731] text-white font-bold text-sm rounded-xl transition-colors flex items-center justify-center gap-2 min-h-[44px] disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Mengirim Lamaran...</span>
                </>
              ) : (
                <span>Kirimkan Lamaran Cepat</span>
              )}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
