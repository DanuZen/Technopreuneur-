import fs from "fs";
import path from "path";
import { NextFunction, Request, Response, Router } from "express";
import multer from "multer";
import {
  authenticateJWT,
  AuthenticatedRequest,
  requireRole,
} from "../middlewares/auth";
import {
  getDb,
  normalizeJobApplicationRequirements,
  saveDbAsync,
  StoredApplication,
} from "../store/dataStore";
import { rankJobsWithBackendAi } from "../services/aiService";
import {
  createSignedCvUrl,
  resolveLocalObjectPath,
  sanitizeStorageFileName,
  storeCvBuffer,
} from "../services/storageService";
import { optimizeUploadedImageBuffer } from "../utils/imageOptimizer";

const router = Router();

const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;
const ALLOWED_PORTFOLIO_EXTS = new Set([".pdf", ".zip", ".png", ".jpg", ".jpeg"]);
const ALLOWED_CERTIFICATE_EXTS = new Set([".pdf", ".png", ".jpg", ".jpeg"]);

const uploadAttachments = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_ATTACHMENT_BYTES, files: 2 },
}).fields([
  { name: "portfolioFile", maxCount: 1 },
  { name: "certificateFile", maxCount: 1 },
]);

function handleAttachmentUpload(req: Request, res: Response, next: NextFunction) {
  uploadAttachments(req, res, (err: unknown) => {
    if (!err) return next();
    if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({
        message: "Ukuran berkas lampiran melebihi batas maksimal 5 MB per file.",
      });
    }
    return res.status(400).json({
      message: "Gagal memproses berkas lampiran yang diunggah.",
    });
  });
}

function serializeApplication(appItem: StoredApplication, blindMode = false) {
  return {
    id: appItem.id,
    jobId: appItem.jobId,
    userId: blindMode ? undefined : appItem.userId,
    cvId: appItem.cvId,
    codeName: appItem.codeName,
    roleApplied: appItem.roleApplied,
    atsScore: appItem.atsScore,
    matchReason: appItem.matchReason,
    coverLetter: appItem.coverLetter,
    applicantCity: appItem.applicantCity,
    applicantPhone: blindMode ? undefined : appItem.applicantPhone,
    attachments: {
      portfolioUrl: appItem.portfolioUrl,
      portfolioFileName: appItem.portfolioFileName,
      hasPortfolioFile: Boolean(appItem.portfolioStoragePath),
      certificateTitle: appItem.certificateTitle,
      certificateFileName: appItem.certificateFileName,
      hasCertificateFile: Boolean(appItem.certificateStoragePath),
    },
    status: appItem.status,
    candidateSummary: appItem.candidateSummary,
    createdAt: appItem.createdAt,
  };
}

// POST /api/applications
router.post(
  "/",
  authenticateJWT,
  handleAttachmentUpload,
  async (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const userId = req.user?.userId || "";
    const {
      jobId,
      coverLetter,
      applicantPhone,
      applicantCity,
      portfolioUrl,
      certificateTitle,
    } = req.body || {};

    if (!jobId) {
      return res.status(400).json({ message: "ID lowongan wajib disertakan." });
    }

    const job = db.jobs.find((j) => j.id === jobId);
    if (!job || !job.active) {
      return res.status(404).json({ message: "Lowongan tidak ditemukan atau sudah ditutup." });
    }

    const duplicate = db.applications.find(
      (a) => a.jobId === jobId && a.userId === userId
    );
    if (duplicate) {
      return res.json({ success: true, application: serializeApplication(duplicate) });
    }

    const files = (req.files || {}) as Record<string, Express.Multer.File[]>;
    const portfolioFile = files.portfolioFile?.[0];
    const certificateFile = files.certificateFile?.[0];

    if (portfolioFile) {
      const ext = path.extname(portfolioFile.originalname || "").toLowerCase();
      if (!ALLOWED_PORTFOLIO_EXTS.has(ext)) {
        return res.status(415).json({
          message: "Format berkas portofolio harus PDF, ZIP, PNG, atau JPG.",
        });
      }
    }

    if (certificateFile) {
      const ext = path.extname(certificateFile.originalname || "").toLowerCase();
      if (!ALLOWED_CERTIFICATE_EXTS.has(ext)) {
        return res.status(415).json({
          message: "Format berkas sertifikat harus PDF, PNG, atau JPG.",
        });
      }
    }

    const latestCv = db.cvs.find((c) => c.userId === userId);
    const reqs = normalizeJobApplicationRequirements(job.applicationRequirements);

    if (reqs.requireCvCheck && !latestCv) {
      return res.status(400).json({
        message: "Lowongan ini mewajibkan Evaluasi CV ATS terlebih dahulu sebelum melamar.",
        code: "CV_CHECK_REQUIRED",
      });
    }

    if (
      reqs.requireCvCheck &&
      reqs.minAtsScore > 0 &&
      (latestCv?.overallScore ?? 0) < reqs.minAtsScore
    ) {
      return res.status(400).json({
        message: `Skor CV ATS Anda (${latestCv?.overallScore ?? 0}/100) belum memenuhi syarat minimum perusahaan (${reqs.minAtsScore}/100).`,
        code: "MIN_ATS_SCORE_NOT_MET",
      });
    }

    if (reqs.requirePortfolio && !portfolioFile) {
      return res.status(400).json({
        message: "Lowongan ini mewajibkan unggahan Berkas Portofolio (PDF/ZIP/Gambar).",
        code: "PORTFOLIO_REQUIRED",
      });
    }

    if (reqs.requireCertificate && !certificateFile) {
      return res.status(400).json({
        message: "Lowongan ini mewajibkan unggahan Berkas Sertifikat pendukung.",
        code: "CERTIFICATE_REQUIRED",
      });
    }

    const profile = db.profiles.find((p) => p.userId === userId);
    const company = db.companies.find((c) => c.id === job.companyId);

    let matchScore = latestCv?.overallScore || 82;
    let matchReason = "Profil dan keahlian sesuai dengan kebutuhan posisi.";

    if (latestCv?.cvTextExcerpt) {
      const ranked = await rankJobsWithBackendAi(
        latestCv.cvTextExcerpt,
        [job],
        new Map([[job.companyId, company?.keywords || ""]])
      );
      if (ranked[0]) {
        matchScore = ranked[0].matchScore || matchScore;
        matchReason = ranked[0].matchReason?.[0] || matchReason;
      }
    }

    const timestamp = Date.now();
    let portfolioStoragePath: string | undefined;
    let portfolioFileName: string | undefined;
    if (portfolioFile) {
      const optimized = await optimizeUploadedImageBuffer({
        buffer: portfolioFile.buffer,
        originalName: portfolioFile.originalname,
        mimeType: portfolioFile.mimetype || "application/octet-stream",
      });
      const safeName = sanitizeStorageFileName(optimized.fileName);
      const stored = await storeCvBuffer({
        objectName: `applications/${userId}/${job.id}/portfolio_${timestamp}_${safeName}`,
        buffer: optimized.buffer,
        contentType: optimized.contentType,
      });
      portfolioStoragePath = stored.storedPath;
      portfolioFileName = optimized.fileName;
    }

    let certificateStoragePath: string | undefined;
    let certificateFileName: string | undefined;
    if (certificateFile) {
      const optimized = await optimizeUploadedImageBuffer({
        buffer: certificateFile.buffer,
        originalName: certificateFile.originalname,
        mimeType: certificateFile.mimetype || "application/octet-stream",
      });
      const safeName = sanitizeStorageFileName(optimized.fileName);
      const stored = await storeCvBuffer({
        objectName: `applications/${userId}/${job.id}/certificate_${timestamp}_${safeName}`,
        buffer: optimized.buffer,
        contentType: optimized.contentType,
      });
      certificateStoragePath = stored.storedPath;
      certificateFileName = optimized.fileName;
    }

    const codeNumber = 700 + ((db.applications.length * 37 + 41) % 290);
    const eduItem = profile?.education?.[0];
    const expItem = profile?.experiences?.[0];

    const cleanPhone =
      typeof applicantPhone === "string" && applicantPhone.trim()
        ? applicantPhone.trim().slice(0, 40)
        : profile?.contactPhone;
    const cleanCity =
      typeof applicantCity === "string" && applicantCity.trim()
        ? applicantCity.trim().slice(0, 120)
        : profile?.city;
    const cleanPortfolioUrl =
      typeof portfolioUrl === "string" && portfolioUrl.trim()
        ? portfolioUrl.trim().slice(0, 500)
        : undefined;
    const cleanCertTitle =
      typeof certificateTitle === "string" && certificateTitle.trim()
        ? certificateTitle.trim().slice(0, 180)
        : undefined;

    const newApp: StoredApplication = {
      id: `app-${timestamp}`,
      jobId: job.id,
      userId,
      cvId: latestCv?.cvId,
      codeName: `Kandidat #ATS-${codeNumber}`,
      roleApplied: job.title,
      atsScore: matchScore,
      matchReason,
      coverLetter:
        typeof coverLetter === "string" && coverLetter.trim()
          ? coverLetter.trim()
          : undefined,
      applicantPhone: cleanPhone,
      applicantCity: cleanCity,
      portfolioUrl: cleanPortfolioUrl,
      portfolioFileName,
      portfolioStoragePath,
      certificateTitle: cleanCertTitle,
      certificateFileName,
      certificateStoragePath,
      status: "submitted" as const,
      candidateSummary: {
        headline: profile?.headline || "Kandidat Terdaftar",
        education: eduItem
          ? `${eduItem.degree} ${eduItem.field} - ${eduItem.institution} (${eduItem.graduationYear})`
          : "Pendidikan Tersimpan di Sistem",
        skills: profile?.skills?.technical || [],
        experienceHighlight:
          expItem?.description || "Pengalaman proyek tersimpan di sistem.",
        cvSource: latestCv?.source || ("upload" as const),
      },
      createdAt: new Date().toISOString(),
    };

    db.applications.unshift(newApp);
    await saveDbAsync(db);

    return res.status(201).json({
      success: true,
      application: serializeApplication(newApp),
    });
  }
);

// GET /api/applications/me
router.get("/me", authenticateJWT, (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  const list = db.applications
    .filter((a) => a.userId === req.user?.userId)
    .map((a) => serializeApplication(a));
  return res.json(list);
});

// GET /api/applications/job/:jobId
router.get(
  "/job/:jobId",
  authenticateJWT,
  requireRole(["employer", "admin"]),
  (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const blindMode = db.standards.blindScreeningRequired;
    const list = db.applications
      .filter((a) => a.jobId === req.params.jobId)
      .sort((a, b) => b.atsScore - a.atsScore)
      .map((a) => serializeApplication(a, blindMode));
    return res.json({ applicants: list });
  }
);

// GET /api/applications/:id/attachments/:type (portfolio | certificate)
router.get(
  "/:id/attachments/:type",
  authenticateJWT,
  requireRole(["employer", "admin", "jobseeker"]),
  async (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const appItem = db.applications.find((a) => a.id === req.params.id);
    if (!appItem) {
      return res.status(404).json({ message: "Data lamaran tidak ditemukan." });
    }

    const attachmentType = req.params.type;
    if (attachmentType !== "portfolio" && attachmentType !== "certificate") {
      return res.status(400).json({ message: "Tipe lampiran tidak valid." });
    }

    const userRole = req.user?.role;
    const userId = req.user?.userId;
    if (userRole === "jobseeker" && appItem.userId !== userId) {
      return res.status(403).json({ message: "Akses ditolak." });
    }
    if (userRole === "employer") {
      const company =
        db.companies.find((c) => c.ownerUserId === userId) || db.companies[0];
      const job = db.jobs.find((j) => j.id === appItem.jobId);
      if (!job || !company || job.companyId !== company.id) {
        return res.status(403).json({ message: "Akses ditolak untuk lowongan perusahaan lain." });
      }
    }

    const storedPath =
      attachmentType === "portfolio"
        ? appItem.portfolioStoragePath
        : appItem.certificateStoragePath;
    const fileName =
      attachmentType === "portfolio"
        ? appItem.portfolioFileName || "portofolio"
        : appItem.certificateFileName || "sertifikat";

    if (!storedPath) {
      return res.status(404).json({ message: "Berkas lampiran tidak tersedia." });
    }

    const signedUrl = await createSignedCvUrl(storedPath, 900);
    if (req.query.mode === "url") {
      return res.json({ url: signedUrl, fileName });
    }

    const localPath = resolveLocalObjectPath(storedPath);
    if (localPath && fs.existsSync(localPath)) {
      return res.download(localPath, fileName);
    }

    if (signedUrl) {
      try {
        const remote = await fetch(signedUrl);
        if (remote.ok) {
          const arrayBuf = await remote.arrayBuffer();
          const contentType =
            remote.headers.get("content-type") || "application/octet-stream";
          res.setHeader("Content-Type", contentType);
          res.setHeader(
            "Content-Disposition",
            `attachment; filename="${sanitizeStorageFileName(fileName)}"`
          );
          return res.send(Buffer.from(arrayBuf));
        }
      } catch {
        // fall through to 404
      }
    }

    return res.status(404).json({
      message: "Berkas lampiran belum tersedia di storage saat ini.",
    });
  }
);

export default router;
