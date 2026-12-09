import { Router, Response } from "express";
import {
  authenticateJWT,
  AuthenticatedRequest,
  requireRole,
} from "../middlewares/auth";
import {
  getDb,
  normalizeJobApplicationRequirements,
  saveDb,
  saveDbAsync,
  StoredJob,
} from "../store/dataStore";
import { embedTextsWithBackendAi } from "../services/aiService";
import { deleteStoredCvObject } from "../services/storageService";
import { moderateJobPosting } from "../utils/jobModeration";

const router = Router();

function getEmployerCompany(userId?: string) {
  const db = getDb();
  return (
    db.companies.find((c) => c.ownerUserId === userId) || db.companies[0]
  );
}

function formatWorkTypeLabel(workType: StoredJob["workType"]): string {
  if (workType === "internship") return "Internship";
  if (workType === "contract") return "Contract";
  if (workType === "part-time") return "Part-time";
  if (workType === "remote") return "Remote";
  return "Full-time";
}

function normalizeWorkTypeInput(raw?: string): StoredJob["workType"] {
  const v = String(raw || "Full-time").trim().toLowerCase();
  if (v === "internship" || v === "magang") return "internship";
  if (v === "contract" || v === "kontrak") return "contract";
  if (v === "part-time" || v === "part time") return "part-time";
  if (v === "remote") return "remote";
  return "full-time";
}

function parseSkillsInput(raw: unknown, fallbackKeywords: string): string[] {
  if (Array.isArray(raw)) {
    const cleaned = raw.map((s) => String(s).trim()).filter(Boolean);
    if (cleaned.length > 0) return cleaned;
  } else if (typeof raw === "string" && raw.trim()) {
    const cleaned = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (cleaned.length > 0) return cleaned;
  }
  const kwSkills = (fallbackKeywords || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return kwSkills.length > 0 ? kwSkills : ["Komunikasi", "Analisis Data"];
}

function serializeCompanyJob(j: StoredJob, applicantsCount: number) {
  return {
    id: j.id,
    companyId: j.companyId,
    companyName: j.companyName,
    title: j.title,
    location: j.location,
    type: formatWorkTypeLabel(j.workType),
    workType: j.workType,
    salaryRange: j.salaryRange || "",
    description: j.description,
    requiredSkills: j.requiredSkills || [],
    applicationRequirements: normalizeJobApplicationRequirements(
      j.applicationRequirements
    ),
    applicants: applicantsCount,
    active: j.active,
    postedAt: j.postedAt,
  };
}

// GET /api/company/jobs
router.get(
  "/jobs",
  authenticateJWT,
  requireRole(["employer"]),
  (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const company = getEmployerCompany(req.user?.userId);
    const jobs = db.jobs
      .filter((j) => j.companyId === company.id)
      .map((j) => {
        const applicantsCount = db.applications.filter(
          (a) => a.jobId === j.id
        ).length;
        return serializeCompanyJob(j, applicantsCount);
      });
    return res.json(jobs);
  }
);

// POST /api/company/jobs
router.post(
  "/jobs",
  authenticateJWT,
  requireRole(["employer"]),
  async (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const company = getEmployerCompany(req.user?.userId);

    if (company.status !== "verified") {
      return res.status(403).json({
        message: "Perusahaan Anda masih dalam antrean audit dan verifikasi Admin.",
      });
    }

    const {
      title,
      location,
      type,
      workType: rawWorkType,
      salaryRange,
      description,
      requiredSkills,
      applicationRequirements,
    } = req.body || {};
    if (!title || !String(title).trim()) {
      return res.status(400).json({ message: "Nama posisi lowongan wajib diisi." });
    }

    const moderation = moderateJobPosting({ title, description });
    if (!moderation.allowed) {
      return res.status(400).json({ message: moderation.reason });
    }

    const workType = normalizeWorkTypeInput(rawWorkType || type);
    const skills = parseSkillsInput(requiredSkills, company.keywords || "");

    const newJob: StoredJob = {
      id: `job-${Date.now()}`,
      companyId: company.id,
      companyName: company.companyName,
      title: String(title).trim(),
      location: String(location || company.city || "Indonesia (Remote)").trim(),
      workType,
      salaryRange: salaryRange ? String(salaryRange).trim() : undefined,
      source: "internal",
      description:
        description && String(description).trim()
          ? String(description).trim()
          : `Lowongan ${String(title).trim()} di ${company.companyName}. Membutuhkan kompetensi ${skills.join(", ")}.`,
      requiredSkills: skills,
      applicationRequirements: normalizeJobApplicationRequirements(
        applicationRequirements
      ),
      active: true,
      postedAt: new Date().toISOString(),
    };

    const jobSummaryText = `${newJob.title}. ${newJob.description}. Kata kunci: ${newJob.requiredSkills.join(", ")}`;
    const vectors = await embedTextsWithBackendAi([jobSummaryText]);
    const enrichedJob: StoredJob = {
      ...newJob,
      ...(vectors && vectors[0] ? { jobEmbedding: vectors[0] } : {}),
    };

    db.jobs.unshift(enrichedJob);
    await saveDbAsync(db);

    return res.status(201).json(serializeCompanyJob(enrichedJob, 0));
  }
);

async function handleUpdateCompanyJob(req: AuthenticatedRequest, res: Response) {
  const db = getDb();
  const company = getEmployerCompany(req.user?.userId);
  const job = db.jobs.find(
    (j) => j.id === req.params.id && j.companyId === company.id
  );
  if (!job) {
    return res.status(404).json({ message: "Lowongan tidak ditemukan." });
  }

  const {
    title,
    location,
    type,
    workType,
    salaryRange,
    description,
    requiredSkills,
    applicationRequirements,
    active,
  } = req.body || {};

  const nextTitle = title !== undefined ? String(title).trim() : job.title;
  const nextDescription =
    description !== undefined ? String(description).trim() : job.description;

  if (!nextTitle) {
    return res.status(400).json({ message: "Nama posisi lowongan wajib diisi." });
  }

  if (title !== undefined || description !== undefined) {
    const moderation = moderateJobPosting({
      title: nextTitle,
      description: nextDescription,
    });
    if (!moderation.allowed) {
      return res.status(400).json({ message: moderation.reason });
    }
  }

  const contentChanged =
    nextTitle !== job.title ||
    nextDescription !== job.description ||
    requiredSkills !== undefined;

  job.title = nextTitle;
  if (location !== undefined) {
    job.location = String(location).trim() || job.location;
  }
  if (workType !== undefined || type !== undefined) {
    job.workType = normalizeWorkTypeInput(workType || type);
  }
  if (salaryRange !== undefined) {
    const trimmedSalary = String(salaryRange).trim();
    job.salaryRange = trimmedSalary || undefined;
  }
  job.description = nextDescription || job.description;
  if (requiredSkills !== undefined) {
    job.requiredSkills = parseSkillsInput(requiredSkills, company.keywords || "");
  }
  if (applicationRequirements !== undefined) {
    job.applicationRequirements = normalizeJobApplicationRequirements(
      applicationRequirements
    );
  }

  if (typeof active === "boolean") {
    job.active = active;
  } else if (
    req.method === "PATCH" &&
    title === undefined &&
    location === undefined &&
    type === undefined &&
    workType === undefined &&
    salaryRange === undefined &&
    description === undefined &&
    requiredSkills === undefined &&
    applicationRequirements === undefined
  ) {
    job.active = !job.active;
  }

  if (contentChanged) {
    const jobSummaryText = `${job.title}. ${job.description}. Kata kunci: ${job.requiredSkills.join(", ")}`;
    const vectors = await embedTextsWithBackendAi([jobSummaryText]);
    if (vectors && vectors[0]) {
      job.jobEmbedding = vectors[0];
    }
  }

  await saveDbAsync(db);

  const applicantsCount = db.applications.filter((a) => a.jobId === job.id).length;
  return res.json(serializeCompanyJob(job, applicantsCount));
}

// PUT /api/company/jobs/:id (Edit lengkap lowongan)
router.put(
  "/jobs/:id",
  authenticateJWT,
  requireRole(["employer"]),
  handleUpdateCompanyJob
);

// PATCH /api/company/jobs/:id (Toggle aktif atau edit parsial)
router.patch(
  "/jobs/:id",
  authenticateJWT,
  requireRole(["employer"]),
  handleUpdateCompanyJob
);

// DELETE /api/company/jobs/:id
router.delete(
  "/jobs/:id",
  authenticateJWT,
  requireRole(["employer"]),
  async (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const company = getEmployerCompany(req.user?.userId);
    const target = db.jobs.find(
      (j) => j.id === req.params.id && j.companyId === company.id
    );
    if (!target) {
      return res.status(404).json({ message: "Lowongan tidak ditemukan." });
    }
    const relatedApps = db.applications.filter((a) => a.jobId === target.id);
    for (const appItem of relatedApps) {
      await deleteStoredCvObject(appItem.portfolioStoragePath);
      await deleteStoredCvObject(appItem.certificateStoragePath);
    }
    db.jobs = db.jobs.filter((j) => j.id !== target.id);
    db.applications = db.applications.filter((a) => a.jobId !== target.id);
    db.savedJobs = (db.savedJobs || []).filter((s) => s.jobId !== target.id);
    await saveDbAsync(db);
    return res.json({ success: true, message: "Lowongan berhasil dihapus." });
  }
);

// GET /api/company/applicants
router.get(
  "/applicants",
  authenticateJWT,
  requireRole(["employer"]),
  (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const company = getEmployerCompany(req.user?.userId);
    const companyJobIds = new Set(
      db.jobs.filter((j) => j.companyId === company.id).map((j) => j.id)
    );
    const statusFilter = String(req.query.status || "all").toLowerCase();
    const blindMode = db.standards.blindScreeningRequired;

    let list = db.applications.filter((a) => companyJobIds.has(a.jobId));
    if (statusFilter !== "all") {
      list = list.filter((a) => a.status === statusFilter);
    }

    const mapped = list
      .sort((a, b) => b.atsScore - a.atsScore)
      .map((a) => {
        const user = db.users.find((u) => u.id === a.userId);
        return {
          id: a.id,
          jobId: a.jobId,
          codeName: blindMode ? a.codeName : user?.name || a.codeName,
          roleApplied: a.roleApplied,
          atsScore: a.atsScore,
          matchReason: a.matchReason,
          coverLetter: a.coverLetter,
          applicantCity: a.applicantCity,
          applicantPhone: blindMode ? undefined : a.applicantPhone,
          attachments: {
            portfolioUrl: a.portfolioUrl,
            portfolioFileName: a.portfolioFileName,
            hasPortfolioFile: Boolean(a.portfolioStoragePath),
            certificateTitle: a.certificateTitle,
            certificateFileName: a.certificateFileName,
            hasCertificateFile: Boolean(a.certificateStoragePath),
          },
          status: a.status,
          candidateSummary: a.candidateSummary,
        };
      });

    return res.json(mapped);
  }
);

// PATCH /api/company/applicants/:id/status
router.patch(
  "/applicants/:id/status",
  authenticateJWT,
  requireRole(["employer"]),
  (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const { status } = req.body || {};
    if (!["submitted", "reviewed", "shortlisted", "rejected"].includes(status)) {
      return res.status(400).json({ message: "Status pelamar tidak valid." });
    }

    const appItem = db.applications.find((a) => a.id === req.params.id);
    if (!appItem) {
      return res.status(404).json({ message: "Data pelamar tidak ditemukan." });
    }

    appItem.status = status;
    saveDb(db);
    return res.json(appItem);
  }
);

// GET /api/company/profile
router.get(
  "/profile",
  authenticateJWT,
  requireRole(["employer"]),
  (req: AuthenticatedRequest, res: Response) => {
    const company = getEmployerCompany(req.user?.userId);
    return res.json(company);
  }
);

// PUT /api/company/profile
router.put(
  "/profile",
  authenticateJWT,
  requireRole(["employer"]),
  (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const company = getEmployerCompany(req.user?.userId);
    const { companyName, industry, website, city, keywords, description } =
      req.body || {};

    if (companyName !== undefined) company.companyName = String(companyName).trim();
    if (industry !== undefined) company.industry = String(industry).trim();
    if (website !== undefined) company.website = String(website).trim();
    if (city !== undefined) company.city = String(city).trim();
    if (keywords !== undefined) company.keywords = String(keywords).trim();
    if (description !== undefined) company.description = String(description).trim();

    // Sinkronkan nama perusahaan pada lowongan miliknya
    for (const j of db.jobs) {
      if (j.companyId === company.id) {
        j.companyName = company.companyName;
      }
    }

    saveDb(db);
    return res.json(company);
  }
);

export default router;
