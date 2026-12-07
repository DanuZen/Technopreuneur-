"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter, notFound } from "next/navigation";
import Link from "next/link";
import {
  Briefcase,
  Users,
  ShieldCheck,
  ArrowUpRight,
  FileCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  Building2,
  Plus,
  X,
} from "lucide-react";
import { DashboardPageHeading } from "@/components/dashboard/dashboard-page-heading";
import { DashboardPageSkeleton } from "@/components/ui/dashboard-skeleton";
import { ModalShell } from "@/components/ui/modal-shell";
import {
  CompanyFunnelDiagram,
  CompanyTrendDiagram,
  AdminModerationDiagram,
  AdminPipelineDiagram,
} from "@/components/dashboard/dashboard-diagrams";
import { isValidDashboardRole } from "@/lib/routes";
import { api } from "@/lib/api";

type ApplicantStatus = "submitted" | "reviewed" | "shortlisted" | "rejected";

interface CompanyApplicant {
  id: string;
  codeName: string;
  roleApplied: string;
  atsScore: number;
  matchReason: string;
  status: ApplicantStatus;
}

interface CompanyJobItem {
  id: string;
  title: string;
  location: string;
  type: string;
  salaryRange?: string;
  description?: string;
  requiredSkills?: string[];
  applicants: number;
  active?: boolean;
}

const INITIAL_COMPANY_JOBS: CompanyJobItem[] = [
  {
    id: "job-1",
    title: "Junior Frontend Developer",
    location: "Jakarta (Hybrid)",
    type: "Full-time",
    applicants: 14,
  },
  {
    id: "job-2",
    title: "UI/UX Product Designer",
    location: "Remote",
    type: "Full-time",
    applicants: 9,
  },
  {
    id: "job-3",
    title: "Backend Node.js Engineer",
    location: "Bandung (On-site)",
    type: "Contract",
    applicants: 7,
  },
];

const INITIAL_APPLICANTS: CompanyApplicant[] = [
  {
    id: "cand-01",
    codeName: "Kandidat #ATS-8841",
    roleApplied: "Junior Frontend Developer",
    atsScore: 91,
    matchReason: "Menguasai React, Next.js, TypeScript, dan portofolio proyek terukur.",
    status: "shortlisted",
  },
  {
    id: "cand-02",
    codeName: "Kandidat #ATS-7520",
    roleApplied: "UI/UX Product Designer",
    atsScore: 86,
    matchReason: "Struktur pengalaman desain sistem rapi dan metrik konversi jelas.",
    status: "reviewed",
  },
  {
    id: "cand-03",
    codeName: "Kandidat #ATS-6394",
    roleApplied: "Backend Node.js Engineer",
    atsScore: 79,
    matchReason: "Pengalaman REST API solid, perlu penguatan optimasi query database.",
    status: "submitted",
  },
];

function CompanyDashboardView() {
  const [jobs, setJobs] = useState<CompanyJobItem[]>(INITIAL_COMPANY_JOBS);
  const [applicants, setApplicants] = useState<CompanyApplicant[]>(INITIAL_APPLICANTS);
  const [showNewJobForm, setShowNewJobForm] = useState(false);
  const [newJobTitle, setNewJobTitle] = useState("");
  const [newJobLocation, setNewJobLocation] = useState("");
  const [newJobType, setNewJobType] = useState("Full-time");
  const [newJobDescription, setNewJobDescription] = useState("");
  const [newJobError, setNewJobError] = useState<string | null>(null);
  const [savingJob, setSavingJob] = useState(false);
  const [selectedJob, setSelectedJob] = useState<CompanyJobItem | null>(null);

  useEffect(() => {
    api
      .getCompanyJobs<CompanyJobItem[]>()
      .then((res) => {
        if (Array.isArray(res)) setJobs(res);
      })
      .catch(() => {});

    api
      .getCompanyApplicants<CompanyApplicant[]>("all")
      .then((res) => {
        if (Array.isArray(res) && res.length > 0) setApplicants(res);
      })
      .catch(() => {});
  }, []);

  const handleAddJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newJobTitle.trim() || savingJob) return;
    setNewJobError(null);
    setSavingJob(true);
    const cleanTitle = newJobTitle.trim();
    const cleanLoc = newJobLocation.trim() || "Indonesia (Remote)";
    try {
      const created = await api.createCompanyJob<CompanyJobItem>({
        title: cleanTitle,
        location: cleanLoc,
        type: newJobType,
        description: newJobDescription.trim() || undefined,
      });
      setJobs((prev) => [created, ...prev]);
      setNewJobTitle("");
      setNewJobLocation("");
      setNewJobType("Full-time");
      setNewJobDescription("");
      setShowNewJobForm(false);
    } catch (err) {
      setNewJobError(
        err instanceof Error
          ? err.message
          : "Gagal menerbitkan lowongan baru ke server."
      );
    } finally {
      setSavingJob(false);
    }
  };

  const shortlistedCount = applicants.filter((a) => a.status === "shortlisted").length;
  const reviewedCount = applicants.filter((a) => a.status === "reviewed").length;
  const rejectedCount = applicants.filter((a) => a.status === "rejected").length;

  return (
    <main className="min-h-full lg:h-full lg:min-h-0 w-full px-3.5 sm:px-6 pt-1 sm:pt-1.5 pb-3 sm:pb-4 flex flex-col gap-3 lg:overflow-hidden">
      <DashboardPageHeading
        badge="Portal Perusahaan"
        titleLine1="Temukan talenta muda"
        titleLine2Prefix="dengan kesiapan"
        titleHighlight="paling sesuai!"
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowNewJobForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#ce2731] hover:bg-[#0f2c56] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Pasang Lowongan</span>
            </button>
            <Link
              href="/jobs"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0f2c56] hover:bg-[#ce2731] text-white text-xs font-bold transition-colors"
            >
              <span>Portal Lowongan</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        }
      />

      {showNewJobForm && (
        <ModalShell
          onClose={() => setShowNewJobForm(false)}
          ariaLabel="Publikasikan Lowongan Baru"
          badge="Lowongan Baru"
          headerPills={
            <>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/15 text-white/95 text-[10px] font-bold uppercase tracking-wider">
                Mitra Internal
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/15 text-white/95 text-[10px] font-bold uppercase tracking-wider">
                Blind Screening
              </span>
            </>
          }
          title="Publikasikan Lowongan Baru"
          subtitle="Tambahkan posisi kerja baru tanpa mengganggu tata letak dashboard."
          size="md"
          onSubmit={handleAddJob}
          footer={
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setShowNewJobForm(false)}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-white border border-slate-200 text-[#0f2c56] hover:border-[#0f2c56] text-xs font-bold cursor-pointer transition-colors"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingJob}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-[#ce2731] hover:bg-[#0f2c56] disabled:opacity-60 text-white text-xs font-extrabold transition-colors cursor-pointer"
              >
                {savingJob ? "Menyimpan..." : "Simpan & Terbitkan"}
              </button>
            </div>
          }
        >
          <div className="space-y-3.5">
            {newJobError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-[#ce2731]">
                {newJobError}
              </div>
            )}
            <label className="block space-y-1.5">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0f2c56]">
                Judul Posisi Lowongan
              </span>
              <input
                type="text"
                value={newJobTitle}
                onChange={(e) => setNewJobTitle(e.target.value)}
                placeholder="Contoh: Junior Product Manager"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-[#0f2c56] focus:outline-none focus:border-[#0f2c56]"
                required
              />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0f2c56]">
                  Lokasi / Sistem Kerja
                </span>
                <input
                  type="text"
                  value={newJobLocation}
                  onChange={(e) => setNewJobLocation(e.target.value)}
                  placeholder="Contoh: Jakarta (Hybrid)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-[#0f2c56] focus:outline-none focus:border-[#0f2c56]"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0f2c56]">
                  Tipe Pekerjaan
                </span>
                <select
                  value={newJobType}
                  onChange={(e) => setNewJobType(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#0f2c56] focus:outline-none focus:border-[#0f2c56]"
                >
                  <option value="Full-time">Full-time</option>
                  <option value="Part-time">Part-time</option>
                  <option value="Contract">Contract</option>
                  <option value="Internship">Internship</option>
                  <option value="Remote">Remote</option>
                </select>
              </label>
            </div>
            <label className="block space-y-1.5">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0f2c56]">
                Deskripsi Singkat
              </span>
              <textarea
                rows={3}
                value={newJobDescription}
                onChange={(e) => setNewJobDescription(e.target.value)}
                placeholder="Ringkasan tanggung jawab & kualifikasi utama..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-[#0f2c56] focus:outline-none focus:border-[#0f2c56] resize-none"
              />
            </label>
          </div>
        </ModalShell>
      )}

      {selectedJob && (
        <ModalShell
          onClose={() => setSelectedJob(null)}
          ariaLabel={`Detail lowongan ${selectedJob.title}`}
          size="md"
          badge={selectedJob.active === false ? "Dijeda" : "Aktif"}
          title={selectedJob.title}
          subtitle={`${selectedJob.location} • ${selectedJob.type}`}
          footer={
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setSelectedJob(null)}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-white border border-slate-200 text-[#0f2c56] text-xs font-bold cursor-pointer"
              >
                Tutup
              </button>
              <Link
                href="/company/dashboard/lowongan"
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#ce2731] hover:bg-[#0f2c56] text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <span>Kelola &amp; Edit Lowongan</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          }
        >
          <div className="space-y-3">
            <p className="text-xs text-slate-600 leading-relaxed">
              {selectedJob.description ||
                `Posisi ${selectedJob.title} (${selectedJob.type}) di ${selectedJob.location}.`}
            </p>
            {selectedJob.requiredSkills && selectedJob.requiredSkills.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {selectedJob.requiredSkills.map((sk, idx) => (
                  <span
                    key={idx}
                    className="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-[#0f2c56] text-white font-bold"
                  >
                    {sk}
                  </span>
                ))}
              </div>
            )}
          </div>
        </ModalShell>
      )}

      <div className="flex-1 min-h-0 grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Kolom Kiri: Panel Navy Ringkasan Rekrutmen + Daftar Lowongan Aktif */}
        <div className="xl:col-span-5 flex flex-col gap-4">
          <div className="bg-[#0f2c56] text-white rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ce2731] text-white text-[11px] font-bold uppercase tracking-wider">
                <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>AI Blind Screening</span>
              </span>
              <span className="text-xs font-extrabold text-white">Aktif</span>
            </div>

            <div className="flex items-center gap-4">
              <svg
                viewBox="0 0 96 84"
                className="w-20 h-auto shrink-0"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <rect x="6" y="8" width="84" height="68" rx="10" fill="#FFFFFF" />
                <rect x="16" y="18" width="38" height="6" rx="3" fill="#0F2C56" />
                <rect x="16" y="30" width="64" height="4" rx="2" fill="#CBD5E1" />
                <rect x="16" y="38" width="52" height="4" rx="2" fill="#CBD5E1" />
                <rect x="16" y="50" width="28" height="14" rx="7" fill="#CE2731" />
                <rect x="48" y="50" width="32" height="14" rx="7" fill="#EDF2F9" />
              </svg>
              <div>
                <h2 className="text-base sm:text-lg font-extrabold tracking-tight leading-snug text-white">
                  Ringkasan Rekrutmen Perusahaan
                </h2>
                <p className="text-xs text-white mt-1 leading-relaxed">
                  Kandidat diperingkat otomatis berdasarkan kecocokan kompetensi tanpa atribut sensitif.
                </p>
              </div>
            </div>

            <div className="border-t border-white/15 divide-y divide-white/10 text-xs text-white">
              <div className="py-2 flex items-center justify-between gap-3">
                <span>Lowongan Aktif</span>
                <span className="font-bold">{jobs.length} Posisi</span>
              </div>
              <div className="py-2 flex items-center justify-between gap-3">
                <span>Pelamar Terkurasi</span>
                <span className="font-bold">{applicants.length} Kandidat</span>
              </div>
              <div className="pt-2 flex items-center justify-between gap-3">
                <span>Masuk Shortlist</span>
                <span className="font-bold">{shortlistedCount} Kandidat</span>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-3xl p-5 flex-1 space-y-3 text-[#0f2c56]">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#0f2c56] text-white flex items-center justify-center shrink-0">
                <Briefcase className="w-4 h-4" aria-hidden="true" />
              </div>
              <p className="text-xs font-extrabold uppercase tracking-wider">
                Lowongan Aktif Anda
              </p>
            </div>

            <div className="divide-y divide-slate-200/80">
              {jobs.map((job) => (
                <button
                  key={job.id}
                  type="button"
                  onClick={() => setSelectedJob(job)}
                  className="w-full text-left py-3 flex items-center justify-between gap-3 hover:bg-slate-50 px-1.5 rounded-xl transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-extrabold truncate">{job.title}</p>
                    <p className="text-xs truncate">
                      {job.location} &middot; {job.type}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-[#edf2f9] text-[#0f2c56] text-[11px] font-bold shrink-0">
                    {job.applicants} Pelamar
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Diagram Analitik Rekrutmen */}
        <div className="xl:col-span-7 flex flex-col gap-5">
          <CompanyTrendDiagram />
          <CompanyFunnelDiagram
            totalJobs={jobs.length}
            totalApplicants={applicants.length}
            reviewedCount={reviewedCount}
            shortlistedCount={shortlistedCount}
            rejectedCount={rejectedCount}
          />
        </div>
      </div>
    </main>
  );
}

interface PartnerMonitoringItem {
  id: string;
  company: string;
  sector: string;
  location: string;
  complianceStatus: "verified" | "pending" | "incomplete";
  standardScore: string;
}

const MONITORED_PARTNERS: PartnerMonitoringItem[] = [
  {
    id: "pm-1",
    company: "PT Teknologi Nusantara",
    sector: "Software & Cloud",
    location: "Jakarta Selatan",
    complianceStatus: "pending",
    standardScore: "92% Siap",
  },
  {
    id: "pm-2",
    company: "Studio Analitik Indonesia",
    sector: "Data & Riset",
    location: "Remote",
    complianceStatus: "pending",
    standardScore: "84% Siap",
  },
  {
    id: "pm-3",
    company: "Karya Digital Mandiri",
    sector: "Produk Digital",
    location: "Yogyakarta",
    complianceStatus: "verified",
    standardScore: "100% Patuh",
  },
];

function AdminDashboardView() {
  const [partners, setPartners] = useState<PartnerMonitoringItem[]>(MONITORED_PARTNERS);
  const [totalJobseekers, setTotalJobseekers] = useState<number>(1248);
  const [totalPartnerCompanies, setTotalPartnerCompanies] = useState<number>(24);

  useEffect(() => {
    api
      .getAdminOverview<{
        totalJobseekers?: number;
        totalPartnerCompanies?: number;
      }>()
      .then((ov) => {
        if (!ov) return;
        if (typeof ov.totalJobseekers === "number") {
          setTotalJobseekers(ov.totalJobseekers);
        }
        if (typeof ov.totalPartnerCompanies === "number") {
          setTotalPartnerCompanies(ov.totalPartnerCompanies);
        }
      })
      .catch(() => {});

    api
      .getAdminPartners<
        Array<{
          id: string;
          company: string;
          sector: string;
          location: string;
          status: "verified" | "pending" | "incomplete";
          legalityDoc: string;
        }>
      >()
      .then((res) => {
        if (Array.isArray(res) && res.length > 0) {
          setPartners(
            res.map((r) => ({
              id: r.id,
              company: r.company,
              sector: r.sector,
              location: r.location,
              complianceStatus: r.status,
              standardScore:
                r.status === "verified"
                  ? "100% Patuh"
                  : r.status === "incomplete"
                  ? "Perlu Revisi"
                  : r.legalityDoc,
            }))
          );
        }
      })
      .catch(() => {});
  }, []);

  const handlePartnerAudit = (
    id: string,
    complianceStatus: "verified" | "incomplete"
  ) => {
    setPartners((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              complianceStatus,
              standardScore:
                complianceStatus === "verified" ? "100% Terverifikasi" : "Perlu Revisi",
            }
          : item
      )
    );
    api.auditAdminPartner(id, { status: complianceStatus }).catch(() => {});
  };

  const verifiedCount = partners.filter((p) => p.complianceStatus === "verified").length;
  const pendingCount = partners.filter((p) => p.complianceStatus === "pending").length;
  const incompleteCount = partners.filter((p) => p.complianceStatus === "incomplete").length;

  return (
    <main className="min-h-full lg:h-full lg:min-h-0 w-full px-3.5 sm:px-6 pt-1 sm:pt-1.5 pb-3 sm:pb-4 flex flex-col gap-3 lg:overflow-hidden">
      <DashboardPageHeading
        badge="Panel Administrator"
        titleLine1="Standarisasi ekosistem"
        titleLine2Prefix="dan monitoring mitra"
        titleHighlight="Pasbana!"
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin/dashboard/evaluasi"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#ce2731] hover:bg-[#0f2c56] text-white text-xs font-bold transition-colors"
            >
              <FileCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Atur Standarisasi</span>
            </Link>
            <Link
              href="/admin/dashboard/lowongan"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0f2c56] hover:bg-[#ce2731] text-white text-xs font-bold transition-colors"
            >
              <span>Monitoring Mitra</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        }
      />

      <div className="flex-1 min-h-0 grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* Kolom Kiri: Panel Navy Ringkasan Ekosistem + Diagram Komposisi Mitra */}
        <div className="xl:col-span-5 min-h-0 flex flex-col gap-3.5">
          <div className="shrink-0 bg-[#0f2c56] text-white rounded-3xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ce2731] text-white text-[11px] font-bold uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Tata Kelola Standar</span>
              </span>
              <span className="text-xs font-extrabold text-white">Indikator Agregat</span>
            </div>

            <div className="flex items-center gap-4">
              <svg
                viewBox="0 0 96 84"
                className="w-20 h-auto shrink-0"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <rect x="6" y="8" width="84" height="68" rx="10" fill="#FFFFFF" />
                <circle cx="28" cy="30" r="10" fill="#0F2C56" />
                <path
                  d="M24 30L27 33L33 27"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <rect x="44" y="24" width="36" height="5" rx="2.5" fill="#0F2C56" />
                <rect x="44" y="33" width="26" height="4" rx="2" fill="#CBD5E1" />
                <rect x="16" y="50" width="64" height="14" rx="7" fill="#EDF2F9" />
                <rect x="16" y="50" width="44" height="14" rx="7" fill="#CE2731" />
              </svg>
              <div>
                <h2 className="text-base sm:text-lg font-extrabold tracking-tight leading-snug text-white">
                  Ringkasan Ekosistem &amp; Standarisasi
                </h2>
                <p className="text-xs text-white mt-1 leading-relaxed">
                  Pantau jumlah agregat jobseeker, company yang bekerja sama, serta kepatuhan standar platform tanpa intervensi operasional rekrutmen.
                </p>
              </div>
            </div>

            <div className="border-t border-white/15 divide-y divide-white/10 text-xs text-white">
              <div className="py-1.5 flex items-center justify-between gap-3">
                <span>Total Jobseeker Terdaftar</span>
                <span className="font-bold">
                  {totalJobseekers.toLocaleString("id-ID")} Pencari Kerja
                </span>
              </div>
              <div className="py-1.5 flex items-center justify-between gap-3">
                <span>Company Bekerja Sama</span>
                <span className="font-bold">{totalPartnerCompanies} Perusahaan</span>
              </div>
              <div className="pt-1.5 flex items-center justify-between gap-3">
                <span>Menunggu Audit &amp; Verifikasi</span>
                <span className="font-bold">{pendingCount} Perusahaan</span>
              </div>
            </div>
          </div>

          <div className="flex-1 min-h-0">
            <AdminModerationDiagram
              pendingCount={pendingCount}
              approvedCount={verifiedCount}
              rejectedCount={incompleteCount}
            />
          </div>
        </div>

        {/* Kolom Kanan: Audit & Verifikasi Pendaftaran Company + Diagram Pipeline AI */}
        <div className="xl:col-span-7 min-h-0 flex flex-col gap-3.5">
          <div className="shrink-0 bg-white border border-slate-200 rounded-3xl p-4 sm:p-5 flex flex-col justify-between gap-2.5 text-[#0f2c56]">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[#0f2c56] text-white flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider">
                      Audit &amp; Verifikasi Pendaftaran Company
                    </p>
                    <p className="text-[11px] font-medium text-slate-500">
                      Audit legalitas dan verifikasi perusahaan yang mendaftar sebelum resmi bermitra
                    </p>
                  </div>
                </div>
              </div>

              <div className="divide-y divide-slate-200 border-y border-slate-200">
                {partners.map((item) => (
                  <div
                    key={item.id}
                    className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="space-y-0.5">
                      <p className="text-sm font-extrabold">{item.company}</p>
                      <p className="text-xs font-medium text-slate-500">
                        {item.sector} &middot; {item.location} &middot; {item.standardScore}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {item.complianceStatus === "pending" ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handlePartnerAudit(item.id, "verified")}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0f2c56] hover:bg-[#ce2731] text-white text-xs font-bold transition-colors cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Verifikasi</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePartnerAudit(item.id, "incomplete")}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#ce2731] hover:bg-[#0f2c56] text-white text-xs font-bold transition-colors cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Minta Kelengkapan</span>
                          </button>
                        </>
                      ) : (
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-bold text-white ${
                            item.complianceStatus === "verified"
                              ? "bg-[#0f2c56]"
                              : "bg-[#ce2731]"
                          }`}
                        >
                          {item.complianceStatus === "verified"
                            ? "Mitra Terverifikasi"
                            : "Perlu Kelengkapan"}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <p className="text-xs font-medium text-slate-500">
              Admin mengaudit dan memverifikasi perusahaan yang mendaftar serta menetapkan standarisasi platform tanpa mengintervensi ranah rekrutmen company.
            </p>
          </div>

          <div className="flex-1 min-h-0">
            <AdminPipelineDiagram />
          </div>
        </div>
      </div>
    </main>
  );
}

export default function RoleDashboardPage() {
  const params = useParams<{ role: string }>();
  const router = useRouter();
  const role = params?.role || "";

  useEffect(() => {
    if (role === "user") {
      router.replace("/user/dashboard/evaluasi");
    }
  }, [role, router]);

  if (!isValidDashboardRole(role)) {
    notFound();
  }

  if (role === "company") {
    return <CompanyDashboardView />;
  }

  if (role === "admin") {
    return <AdminDashboardView />;
  }

  return <DashboardPageSkeleton />;
}

