"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Building2,
  MapPin,
  FileCheck,
  Loader2,
  AlertCircle,
  Upload,
  FileText,
  Award,
  Link2,
  Phone,
  ShieldCheck,
  X,
  FolderGit2,
  Sparkles,
} from "lucide-react";
import { api } from "@/lib/api";
import { CVAnalysisResult, JobItem } from "@/types";
import { DashboardPageHeading } from "@/components/dashboard/dashboard-page-heading";
import { optimizeImageFile } from "@/lib/image-optimizer";
import {
  JobApplicationRequirements,
  UploadedDocumentMeta,
  DEFAULT_JOB_REQUIREMENTS,
  getJobRequirements,
  formatFileSize,
} from "@/lib/job-requirements";

interface ApplyJobViewProps {
  jobId: string;
}

const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024; // 5 MB

export function ApplyJobView({ jobId }: ApplyJobViewProps) {
  const [job, setJob] = useState<JobItem | null>(null);
  const [loadingJob, setLoadingJob] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [hasOwnCv, setHasOwnCv] = useState(false);
  const [analysis, setAnalysis] = useState<CVAnalysisResult | null>(null);
  const [requirements, setRequirements] = useState<JobApplicationRequirements>(
    DEFAULT_JOB_REQUIREMENTS
  );

  // Detailed Applicant Fields
  const [applicantName, setApplicantName] = useState("");
  const [applicantEmail, setApplicantEmail] = useState("");
  const [applicantPhone, setApplicantPhone] = useState("");
  const [applicantCity, setApplicantCity] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [certificateTitle, setCertificateTitle] = useState("");
  const [coverNote, setCoverNote] = useState("");

  // Uploaded Supporting Files (File binary + UI Metadata)
  const [portfolioFile, setPortfolioFile] = useState<UploadedDocumentMeta | null>(null);
  const [portfolioRawFile, setPortfolioRawFile] = useState<File | null>(null);
  const [certificateFile, setCertificateFile] = useState<UploadedDocumentMeta | null>(null);
  const [certificateRawFile, setCertificateRawFile] = useState<File | null>(null);

  const portfolioInputRef = useRef<HTMLInputElement | null>(null);
  const certificateInputRef = useRef<HTMLInputElement | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    const user = api.getSessionUser();
    const currentAnalysis = api.getCurrentAnalysis();
    setRequirements(getJobRequirements(jobId));

    const applyProfileDefaults = (cv: CVAnalysisResult | null) => {
      if (!cv?.profile) return;
      setApplicantName((prev) => prev || user?.name || cv.profile.fullName || "");
      setApplicantEmail((prev) => prev || user?.email || cv.profile.contactEmail || "");
      setApplicantPhone((prev) => prev || cv.profile.contactPhone || "");
      setApplicantCity((prev) => prev || cv.profile.city || "");
      const firstPortfolioLink = cv.profile.portfolioProjects?.find((p) => p.link)?.link;
      if (firstPortfolioLink) {
        setPortfolioUrl((prev) => prev || firstPortfolioLink);
      }
    };

    if (currentAnalysis) {
      setAnalysis(currentAnalysis);
      setHasOwnCv(true);
      applyProfileDefaults(currentAnalysis);
    } else if (user) {
      setApplicantName(user.name || "");
      setApplicantEmail(user.email || "");
    }

    if (user?.role === "jobseeker") {
      api
        .syncMyCVs()
        .then((list) => {
          const latest = api.getCurrentAnalysis() || list[0] || null;
          if (latest) {
            setAnalysis(latest);
            setHasOwnCv(true);
            applyProfileDefaults(latest);
          }
        })
        .catch(() => {});
    }

    const applyLoadedJob = (found: JobItem) => {
      setJob(found);
      if (found.applicationRequirements) {
        setRequirements({
          requireCvCheck: found.applicationRequirements.requireCvCheck,
          minAtsScore: found.applicationRequirements.minAtsScore ?? 0,
          requirePortfolio: found.applicationRequirements.requirePortfolio,
          requireCertificate: found.applicationRequirements.requireCertificate,
          documentNote: found.applicationRequirements.documentNote || "",
        });
      }
    };

    const loadJob = async () => {
      try {
        if (user?.role === "jobseeker") {
          const recommended = await api.getRecommendedJobs().catch(() => []);
          const foundRec = recommended.find((j) => j.id === jobId);
          if (foundRec) {
            applyLoadedJob(foundRec);
            return;
          }
        }
        const allJobs = await api.getJobs();
        const foundAll = allJobs.find((j) => j.id === jobId);
        if (foundAll) {
          applyLoadedJob(foundAll);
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
  const atsScore = analysis?.overallScore ?? 0;
  const hasEvaluatedCv = Boolean(analysis);
  const meetsMinScore =
    hasEvaluatedCv &&
    (requirements.minAtsScore <= 0 || atsScore >= requirements.minAtsScore);
  const isCvCheckSatisfied = !requirements.requireCvCheck || meetsMinScore;

  const handleFilePick = async (
    file: File | undefined,
    setMeta: (doc: UploadedDocumentMeta | null) => void,
    setRaw: (raw: File | null) => void,
    inputEl: HTMLInputElement | null
  ) => {
    if (!file) return;
    const optimized = await optimizeImageFile(file);
    if (optimized.size > MAX_ATTACHMENT_BYTES) {
      setSubmitError(
        `Ukuran berkas "${optimized.name}" melebihi batas maksimal 5 MB (${formatFileSize(
          optimized.size
        )}).`
      );
      if (inputEl) inputEl.value = "";
      return;
    }
    setSubmitError(null);
    setRaw(optimized);
    setMeta({
      name: optimized.name,
      sizeBytes: optimized.size,
      type: optimized.type || "application/octet-stream",
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!job) return;
    setSubmitError(null);

    if (requirements.requireCvCheck && !hasEvaluatedCv) {
      setSubmitError(
        "Perusahaan mewajibkan evaluasi CV ATS terlebih dahulu sebelum mengirim lamaran."
      );
      return;
    }

    if (
      requirements.requireCvCheck &&
      requirements.minAtsScore > 0 &&
      atsScore < requirements.minAtsScore
    ) {
      setSubmitError(
        `Skor CV ATS Anda (${atsScore}/100) belum memenuhi ambang minimal perusahaan (${requirements.minAtsScore}/100). Perbaiki CV di menu Evaluasi atau Dokumen CV ATS.`
      );
      return;
    }

    if (requirements.requirePortfolio && !portfolioFile) {
      setSubmitError(
        "Lowongan ini mewajibkan unggahan Berkas Portofolio (PDF/ZIP/Gambar)."
      );
      return;
    }

    if (requirements.requireCertificate && !certificateFile) {
      setSubmitError(
        "Lowongan ini mewajibkan unggahan Berkas Sertifikat pendukung."
      );
      return;
    }

    setIsSubmitting(true);

    try {
      await api.applyJob(job.id, {
        coverLetter: coverNote.trim() || undefined,
        applicantPhone: applicantPhone.trim() || undefined,
        applicantCity: applicantCity.trim() || undefined,
        portfolioUrl: portfolioUrl.trim() || undefined,
        certificateTitle: certificateTitle.trim() || undefined,
        portfolioFile: portfolioRawFile,
        certificateFile: certificateRawFile,
      });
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

  const primarySkills = [
    ...(analysis?.profile?.skills?.technical || []),
    ...(analysis?.profile?.skills?.tools || []),
  ].slice(0, 6);

  const latestEducation = analysis?.profile?.education?.[0];

  return (
    <main className="h-full min-h-0 flex flex-col overflow-y-auto lg:overflow-hidden px-3.5 sm:px-6 pt-1 sm:pt-1.5 pb-4 gap-3.5">
      <div className="shrink-0">
        <DashboardPageHeading
          badge="Lamaran Kerja Pasbana"
          titleLine1="Lengkapi berkas"
          titleLine2Prefix="lamaran posisi"
          titleHighlight="pilihan Anda"
          rightSlot={
            <div className="flex items-center gap-2">
              <Link
                href="/user/dashboard/lowongan"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-[#0f2c56] text-xs font-bold text-[#0f2c56] transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Kembali ke Lowongan</span>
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
      </div>

      {/* Fit-to-Layout 12-Column Workspace */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* LEFT COLUMN (5 cols): Ringkasan Posisi, Syarat Wajib Cek CV & Profil ATS */}
        <section className="lg:col-span-5 lg:min-h-0 lg:overflow-y-auto space-y-3.5 pr-0.5">
          {/* Job Banner */}
          <div className="p-4 sm:p-5 rounded-[22px] bg-[#0f2c56] text-white space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1.5 min-w-0">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#ce2731] text-white text-[10px] font-bold uppercase tracking-wider">
                  Lamaran Terverifikasi ATS
                </span>
                <h2 className="text-lg sm:text-xl font-extrabold text-white leading-tight">
                  {job.title}
                </h2>
                <div className="flex flex-wrap items-center gap-2.5 text-xs text-white/85">
                  <span className="flex items-center gap-1 font-semibold text-white">
                    <Building2 className="w-3.5 h-3.5 text-white/80" aria-hidden="true" />
                    {job.companyName}
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-white/80" aria-hidden="true" />
                    {job.location}
                  </span>
                </div>
              </div>

              {showMatchScore && (
                <div className="px-3.5 py-2 rounded-2xl bg-white text-[#0f2c56] text-right shrink-0">
                  <span className="text-lg font-black font-mono text-[#ce2731] leading-none">
                    {job.matchScore}%
                  </span>
                  <p className="text-[9px] uppercase font-mono font-bold text-slate-500 mt-0.5">
                    Cocok AI
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
              <span className="capitalize px-2.5 py-0.5 rounded-full bg-white/15 text-white font-mono font-bold">
                {job.workType}
              </span>
              {job.salaryRange && (
                <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-white font-semibold">
                  {job.salaryRange}
                </span>
              )}
            </div>

            {job.description && (
              <p className="text-xs text-white/85 leading-relaxed border-t border-white/15 pt-2.5">
                {job.description}
              </p>
            )}

            {job.requiredSkills && job.requiredSkills.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {job.requiredSkills.map((skill) => (
                  <span
                    key={skill}
                    className="px-2 py-0.5 rounded-md bg-white/10 text-white text-[10px] font-mono font-semibold"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Checklist Persyaratan Perusahaan & Wajib Cek CV */}
          <div className="bg-white border border-slate-200 rounded-[22px] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#0f2c56]" aria-hidden="true" />
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0f2c56]">
                  Persyaratan Lamaran Perusahaan
                </h3>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  isCvCheckSatisfied
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-red-50 text-[#ce2731] border border-red-200"
                }`}
              >
                {isCvCheckSatisfied ? "Syarat CV Terpenuhi" : "Perlu Evaluasi CV"}
              </span>
            </div>

            <div className="space-y-2 text-xs">
              {/* Item 1: Cek CV ATS */}
              <div className="p-2.5 rounded-xl bg-[#f8fafc] border border-slate-200/80 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-bold text-[#0f2c56]">
                    Evaluasi CV ATS{" "}
                    <span className="text-[#ce2731]">
                      {requirements.requireCvCheck ? "(Wajib)" : "(Disarankan)"}
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-600">
                    {hasEvaluatedCv
                      ? `Skor CV Anda saat ini: ${atsScore}/100${
                          requirements.minAtsScore > 0
                            ? ` (Min. ${requirements.minAtsScore})`
                            : ""
                        }`
                      : "Belum ada hasil evaluasi CV ATS di akun ini."}
                  </p>
                </div>
                <span
                  className={`shrink-0 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                    isCvCheckSatisfied
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-red-100 text-[#ce2731]"
                  }`}
                >
                  {isCvCheckSatisfied ? "Siap" : "Belum"}
                </span>
              </div>

              {/* Item 2: Portofolio */}
              <div className="p-2.5 rounded-xl bg-[#f8fafc] border border-slate-200/80 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-bold text-[#0f2c56]">
                    Berkas Portofolio{" "}
                    <span
                      className={
                        requirements.requirePortfolio ? "text-[#ce2731]" : "text-slate-500"
                      }
                    >
                      {requirements.requirePortfolio ? "(Wajib)" : "(Opsional)"}
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-600 truncate">
                    {portfolioFile
                      ? `${portfolioFile.name} (${formatFileSize(portfolioFile.sizeBytes)})`
                      : "Unggah PDF / ZIP / Gambar proyek terbaik Anda."}
                  </p>
                </div>
                <span
                  className={`shrink-0 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                    portfolioFile
                      ? "bg-emerald-100 text-emerald-700"
                      : requirements.requirePortfolio
                      ? "bg-amber-100 text-amber-800"
                      : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {portfolioFile ? "Terunggah" : requirements.requirePortfolio ? "Wajib" : "Opsional"}
                </span>
              </div>

              {/* Item 3: Sertifikat */}
              <div className="p-2.5 rounded-xl bg-[#f8fafc] border border-slate-200/80 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-bold text-[#0f2c56]">
                    Berkas Sertifikat Pendukung{" "}
                    <span
                      className={
                        requirements.requireCertificate ? "text-[#ce2731]" : "text-slate-500"
                      }
                    >
                      {requirements.requireCertificate ? "(Wajib)" : "(Opsional)"}
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-600 truncate">
                    {certificateFile
                      ? `${certificateFile.name} (${formatFileSize(certificateFile.sizeBytes)})`
                      : "Sertifikat kompetensi, bootcamp, atau pelatihan terkait."}
                  </p>
                </div>
                <span
                  className={`shrink-0 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                    certificateFile
                      ? "bg-emerald-100 text-emerald-700"
                      : requirements.requireCertificate
                      ? "bg-amber-100 text-amber-800"
                      : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {certificateFile
                    ? "Terunggah"
                    : requirements.requireCertificate
                    ? "Wajib"
                    : "Opsional"}
                </span>
              </div>
            </div>

            {requirements.documentNote && (
              <div className="p-3 rounded-xl bg-[#edf2f9] text-[#0f2c56] text-xs space-y-0.5">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                  Catatan Khusus dari Rekruter
                </p>
                <p className="font-medium leading-relaxed">{requirements.documentNote}</p>
              </div>
            )}

            {!isCvCheckSatisfied && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 space-y-2 text-xs">
                <p className="font-bold text-[#ce2731] leading-snug">
                  {!hasEvaluatedCv
                    ? "Anda belum melakukan Cek CV ATS. Perusahaan mewajibkan CV terverifikasi sebelum melamar."
                    : `Skor ATS Anda (${atsScore}/100) masih di bawah syarat minimum (${requirements.minAtsScore}/100).`}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href="/user/dashboard/evaluasi"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#ce2731] hover:bg-[#0f2c56] text-white text-[11px] font-bold transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Cek / Unggah CV Sekarang</span>
                  </Link>
                  <Link
                    href="/user/dashboard/evaluasi/onboarding"
                    className="inline-flex items-center px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-[#0f2c56] text-[#0f2c56] text-[11px] font-bold transition-colors"
                  >
                    Buat CV Baru
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Ringkasan Profil CV Digital ATS */}
          {analysis && (
            <div className="bg-white border border-slate-200 rounded-[22px] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileCheck className="w-4 h-4 text-[#0f2c56]" aria-hidden="true" />
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0f2c56]">
                    Ringkasan CV ATS Terlampir
                  </h3>
                </div>
                <Link
                  href="/user/dashboard/dokumen"
                  className="text-[11px] font-bold text-[#ce2731] hover:underline"
                >
                  Tinjau CV
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-[#f8fafc] border border-slate-200/70">
                  <span className="block text-[10px] font-bold uppercase text-slate-400">
                    Skor Evaluasi ATS
                  </span>
                  <span className="font-mono font-extrabold text-sm text-[#0f2c56]">
                    {analysis.overallScore}/100
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#f8fafc] border border-slate-200/70">
                  <span className="block text-[10px] font-bold uppercase text-slate-400">
                    Target Peran
                  </span>
                  <span className="font-bold text-[#0f2c56] truncate block">
                    {analysis.profile.headline || job.title}
                  </span>
                </div>
              </div>

              {latestEducation && (
                <p className="text-[11px] text-slate-600">
                  <span className="font-bold text-[#0f2c56]">Pendidikan:</span>{" "}
                  {latestEducation.degree} {latestEducation.field} — {latestEducation.institution}
                  {latestEducation.graduationYear ? ` (${latestEducation.graduationYear})` : ""}
                </p>
              )}

              {primarySkills.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {primarySkills.map((sk) => (
                    <span
                      key={sk}
                      className="px-2 py-0.5 rounded-full bg-[#edf2f9] text-[#0f2c56] text-[10px] font-bold"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* RIGHT COLUMN (7 cols): Form Data Detail & Pengumpulan Berkas */}
        <section className="lg:col-span-7 lg:min-h-0 lg:overflow-y-auto pr-0.5">
          {isSubmitted ? (
            <div className="h-full bg-white border border-slate-200 p-6 sm:p-8 rounded-[22px] flex flex-col items-center justify-center text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-[#0f2c56] text-white flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
              </div>
              <div className="space-y-1.5 max-w-md">
                <h3 className="text-xl font-extrabold text-[#0f2c56]">
                  Lamaran &amp; Berkas Berhasil Terkirim
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Profil ATS, detail kontak, serta berkas pendukung Anda telah diteruskan ke tim rekrutmen{" "}
                  <span className="font-bold text-[#0f2c56]">{job.companyName}</span>.
                </p>
              </div>

              {(portfolioFile || certificateFile || portfolioUrl) && (
                <div className="w-full max-w-md p-3.5 rounded-2xl bg-[#f8fafc] border border-slate-200 text-left text-xs space-y-1">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                    Berkas &amp; Tautan Terlampir
                  </p>
                  {portfolioUrl && (
                    <p className="text-[#0f2c56] truncate">
                      <span className="font-bold">Portofolio URL:</span> {portfolioUrl}
                    </p>
                  )}
                  {portfolioFile && (
                    <p className="text-[#0f2c56] truncate">
                      <span className="font-bold">Berkas Portofolio:</span> {portfolioFile.name} (
                      {formatFileSize(portfolioFile.sizeBytes)})
                    </p>
                  )}
                  {certificateFile && (
                    <p className="text-[#0f2c56] truncate">
                      <span className="font-bold">Berkas Sertifikat:</span>{" "}
                      {certificateTitle ? `${certificateTitle} — ` : ""}
                      {certificateFile.name} ({formatFileSize(certificateFile.sizeBytes)})
                    </p>
                  )}
                </div>
              )}

              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link
                  href="/user/dashboard/lowongan"
                  className="px-6 py-2.5 bg-[#0f2c56] hover:bg-[#ce2731] text-white text-xs font-bold rounded-xl transition-colors"
                >
                  Kembali ke Lowongan Cocok
                </Link>
                <Link
                  href="/jobs"
                  className="px-6 py-2.5 bg-[#edf2f9] hover:bg-slate-200 text-[#0f2c56] text-xs font-bold rounded-xl transition-colors"
                >
                  Cari Lowongan Lain
                </Link>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="bg-white border border-slate-200 p-4 sm:p-6 rounded-[22px] space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-[#0f2c56]">
                    Formulir Data Pelamar &amp; Berkas Pendukung
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Pastikan seluruh data kontak, CV ATS, dan lampiran berkas sesuai dengan kebutuhan posisi.
                  </p>
                </div>
              </div>

              {submitError && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-[#ce2731] text-xs font-bold flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <p>{submitError}</p>
                </div>
              )}

              {/* Data Diri & Kontak Detail */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="block space-y-1.5">
                  <span className="text-[11px] font-bold text-[#0f2c56] uppercase tracking-wider block">
                    Nama Lengkap Pelamar *
                  </span>
                  <input
                    id="apply-name"
                    type="text"
                    required
                    value={applicantName}
                    onChange={(e) => setApplicantName(e.target.value)}
                    placeholder="Contoh: Wira Fikri Ramadanu"
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl text-[#0f2c56] focus:outline-none focus:border-[#0f2c56]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-[11px] font-bold text-[#0f2c56] uppercase tracking-wider block">
                    Alamat Email Aktif *
                  </span>
                  <input
                    id="apply-email"
                    type="email"
                    required
                    value={applicantEmail}
                    onChange={(e) => setApplicantEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl text-[#0f2c56] focus:outline-none focus:border-[#0f2c56]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-[11px] font-bold text-[#0f2c56] uppercase tracking-wider flex items-center gap-1">
                    <Phone className="w-3 h-3" aria-hidden="true" />
                    No. WhatsApp / HP *
                  </span>
                  <input
                    id="apply-phone"
                    type="tel"
                    required
                    value={applicantPhone}
                    onChange={(e) => setApplicantPhone(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl text-[#0f2c56] focus:outline-none focus:border-[#0f2c56]"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-[11px] font-bold text-[#0f2c56] uppercase tracking-wider flex items-center gap-1">
                    <MapPin className="w-3 h-3" aria-hidden="true" />
                    Domisili / Kota *
                  </span>
                  <input
                    id="apply-city"
                    type="text"
                    required
                    value={applicantCity}
                    onChange={(e) => setApplicantCity(e.target.value)}
                    placeholder="Contoh: Padang, Sumatera Barat"
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl text-[#0f2c56] focus:outline-none focus:border-[#0f2c56]"
                  />
                </label>
              </div>

              {/* Tautan Portofolio */}
              <label className="block space-y-1.5">
                <span className="text-[11px] font-bold text-[#0f2c56] uppercase tracking-wider flex items-center gap-1">
                  <Link2 className="w-3 h-3" aria-hidden="true" />
                  Tautan Portofolio / GitHub / LinkedIn (Opsional)
                </span>
                <input
                  id="apply-portfolio-url"
                  type="url"
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                  placeholder="https://github.com/username atau https://portfolio-anda.com"
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl text-[#0f2c56] focus:outline-none focus:border-[#0f2c56]"
                />
              </label>

              {/* Pengumpulan Berkas Portofolio & Sertifikat */}
              <div className="p-3.5 sm:p-4 rounded-2xl bg-[#f8fafc] border border-slate-200 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0f2c56]">
                    Pengumpulan Berkas Lainnya (Maks. 5 MB / file)
                  </span>
                  <span className="text-[10px] font-mono text-slate-500">
                    PDF / ZIP / PNG / JPG
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Upload Portofolio */}
                  <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-xs font-bold text-[#0f2c56] flex items-center gap-1.5">
                        <FolderGit2 className="w-3.5 h-3.5 text-[#0f2c56]" aria-hidden="true" />
                        Berkas Portofolio
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          requirements.requirePortfolio
                            ? "bg-red-50 text-[#ce2731]"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {requirements.requirePortfolio ? "Wajib" : "Opsional"}
                      </span>
                    </div>

                    <input
                      ref={portfolioInputRef}
                      type="file"
                      accept=".pdf,.zip,.png,.jpg,.jpeg"
                      onChange={(e) =>
                        handleFilePick(
                          e.target.files?.[0],
                          setPortfolioFile,
                          setPortfolioRawFile,
                          portfolioInputRef.current
                        )
                      }
                      className="hidden"
                    />

                    {portfolioFile ? (
                      <div className="p-2 rounded-lg bg-[#edf2f9] flex items-center justify-between gap-2">
                        <div className="min-w-0 flex items-center gap-2">
                          <FileText className="w-4 h-4 text-[#0f2c56] shrink-0" />
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-[#0f2c56] truncate">
                              {portfolioFile.name}
                            </p>
                            <p className="text-[10px] text-slate-500">
                              {formatFileSize(portfolioFile.sizeBytes)}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setPortfolioFile(null);
                            setPortfolioRawFile(null);
                            if (portfolioInputRef.current) portfolioInputRef.current.value = "";
                          }}
                          className="p-1 rounded-md hover:bg-white text-slate-500 hover:text-[#ce2731] cursor-pointer"
                          aria-label="Hapus berkas portofolio"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => portfolioInputRef.current?.click()}
                        className="w-full py-3 px-3 rounded-lg border border-dashed border-slate-300 hover:border-[#0f2c56] bg-[#f8fafc] text-xs font-bold text-[#0f2c56] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Pilih File Portofolio</span>
                      </button>
                    )}
                  </div>

                  {/* Upload Sertifikat */}
                  <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-xs font-bold text-[#0f2c56] flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5 text-[#ce2731]" aria-hidden="true" />
                        Berkas Sertifikat
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          requirements.requireCertificate
                            ? "bg-red-50 text-[#ce2731]"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {requirements.requireCertificate ? "Wajib" : "Opsional"}
                      </span>
                    </div>

                    <input
                      ref={certificateInputRef}
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg"
                      onChange={(e) =>
                        handleFilePick(
                          e.target.files?.[0],
                          setCertificateFile,
                          setCertificateRawFile,
                          certificateInputRef.current
                        )
                      }
                      className="hidden"
                    />

                    {certificateFile ? (
                      <div className="p-2 rounded-lg bg-[#edf2f9] flex items-center justify-between gap-2">
                        <div className="min-w-0 flex items-center gap-2">
                          <FileText className="w-4 h-4 text-[#0f2c56] shrink-0" />
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-[#0f2c56] truncate">
                              {certificateFile.name}
                            </p>
                            <p className="text-[10px] text-slate-500">
                              {formatFileSize(certificateFile.sizeBytes)}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setCertificateFile(null);
                            setCertificateRawFile(null);
                            if (certificateInputRef.current) certificateInputRef.current.value = "";
                          }}
                          className="p-1 rounded-md hover:bg-white text-slate-500 hover:text-[#ce2731] cursor-pointer"
                          aria-label="Hapus berkas sertifikat"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => certificateInputRef.current?.click()}
                        className="w-full py-3 px-3 rounded-lg border border-dashed border-slate-300 hover:border-[#0f2c56] bg-[#f8fafc] text-xs font-bold text-[#0f2c56] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Pilih File Sertifikat</span>
                      </button>
                    )}

                    <input
                      type="text"
                      value={certificateTitle}
                      onChange={(e) => setCertificateTitle(e.target.value)}
                      placeholder="Judul sertifikat (misal: Backend Node.js)"
                      className="w-full px-2.5 py-1.5 text-[11px] bg-[#f8fafc] border border-slate-200 rounded-lg text-[#0f2c56] focus:outline-none focus:border-[#0f2c56]"
                    />
                  </div>
                </div>
              </div>

              {/* Catatan Pengantar */}
              <label className="block space-y-1.5">
                <span className="text-[11px] font-bold text-[#0f2c56] uppercase tracking-wider block">
                  Catatan Pengantar &amp; Nilai Tambah (Opsional)
                </span>
                <textarea
                  id="apply-notes"
                  rows={3}
                  value={coverNote}
                  onChange={(e) => setCoverNote(e.target.value)}
                  placeholder="Jelaskan secara ringkas motivasi, ketersediaan mulai kerja, atau proyek relevan..."
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl text-[#0f2c56] focus:outline-none focus:border-[#0f2c56] resize-none"
                />
              </label>

              <button
                type="submit"
                disabled={isSubmitting || !isCvCheckSatisfied}
                className="w-full py-3 px-4 bg-[#0f2c56] hover:bg-[#ce2731] text-white font-bold text-sm rounded-xl transition-colors flex items-center justify-center gap-2 min-h-[44px] disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Mengirim Lamaran &amp; Berkas...</span>
                  </>
                ) : !isCvCheckSatisfied ? (
                  <span>Wajib Evaluasi CV ATS Sebelum Mengirim Lamaran</span>
                ) : (
                  <span>Kirimkan Lamaran &amp; Berkas Pendukung</span>
                )}
              </button>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}
