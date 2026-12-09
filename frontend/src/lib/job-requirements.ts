export interface JobApplicationRequirements {
  requireCvCheck: boolean;
  minAtsScore: number;
  requirePortfolio: boolean;
  requireCertificate: boolean;
  documentNote: string;
}

export interface UploadedDocumentMeta {
  name: string;
  sizeBytes: number;
  type: string;
}

export interface ApplicationSubmissionPayload {
  phone?: string;
  city?: string;
  portfolioUrl?: string;
  portfolioFile?: UploadedDocumentMeta | null;
  certificateTitle?: string;
  certificateFile?: UploadedDocumentMeta | null;
  coverNote?: string;
}

export interface ParsedApplicationSubmission {
  coverNote: string;
  phone?: string;
  city?: string;
  portfolioUrl?: string;
  portfolioFileLabel?: string;
  certificateTitle?: string;
  certificateFileLabel?: string;
}

const STORAGE_KEY = "pasbana_job_requirements";

export const DEFAULT_JOB_REQUIREMENTS: JobApplicationRequirements = {
  requireCvCheck: true,
  minAtsScore: 0,
  requirePortfolio: false,
  requireCertificate: false,
  documentNote: "",
};

function readRequirementMap(): Record<string, JobApplicationRequirements> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function getJobRequirements(jobId: string): JobApplicationRequirements {
  const map = readRequirementMap();
  const saved = map[jobId];
  if (!saved) {
    return { ...DEFAULT_JOB_REQUIREMENTS };
  }
  return {
    requireCvCheck:
      typeof saved.requireCvCheck === "boolean"
        ? saved.requireCvCheck
        : DEFAULT_JOB_REQUIREMENTS.requireCvCheck,
    minAtsScore:
      typeof saved.minAtsScore === "number" && Number.isFinite(saved.minAtsScore)
        ? Math.max(0, Math.min(100, saved.minAtsScore))
        : DEFAULT_JOB_REQUIREMENTS.minAtsScore,
    requirePortfolio: Boolean(saved.requirePortfolio),
    requireCertificate: Boolean(saved.requireCertificate),
    documentNote: typeof saved.documentNote === "string" ? saved.documentNote : "",
  };
}

export function saveJobRequirements(
  jobId: string,
  reqs: JobApplicationRequirements
): void {
  if (typeof window === "undefined" || !jobId) return;
  try {
    const map = readRequirementMap();
    map[jobId] = {
      requireCvCheck: Boolean(reqs.requireCvCheck),
      minAtsScore: Math.max(0, Math.min(100, Number(reqs.minAtsScore) || 0)),
      requirePortfolio: Boolean(reqs.requirePortfolio),
      requireCertificate: Boolean(reqs.requireCertificate),
      documentNote: (reqs.documentNote || "").trim(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const METADATA_HEADER = "---[BERKAS_DAN_PROFIL_PELAMAR]---";

export function buildApplicationPayloadText(
  input: ApplicationSubmissionPayload
): string {
  const lines: string[] = [];
  if (input.phone?.trim()) lines.push(`Telepon: ${input.phone.trim()}`);
  if (input.city?.trim()) lines.push(`Domisili: ${input.city.trim()}`);
  if (input.portfolioUrl?.trim()) {
    lines.push(`Tautan Portofolio: ${input.portfolioUrl.trim()}`);
  }
  if (input.portfolioFile) {
    lines.push(
      `Berkas Portofolio: ${input.portfolioFile.name} (${formatFileSize(
        input.portfolioFile.sizeBytes
      )})`
    );
  }
  if (input.certificateTitle?.trim()) {
    lines.push(`Judul Sertifikat: ${input.certificateTitle.trim()}`);
  }
  if (input.certificateFile) {
    lines.push(
      `Berkas Sertifikat: ${input.certificateFile.name} (${formatFileSize(
        input.certificateFile.sizeBytes
      )})`
    );
  }

  const cleanNote = (input.coverNote || "").trim();
  if (lines.length === 0) return cleanNote;
  if (!cleanNote) return `${METADATA_HEADER}\n${lines.join("\n")}`;
  return `${cleanNote}\n\n${METADATA_HEADER}\n${lines.join("\n")}`;
}

export function parseApplicationPayloadText(
  coverLetter?: string
): ParsedApplicationSubmission {
  if (!coverLetter) {
    return { coverNote: "" };
  }

  const markerIdx = coverLetter.indexOf(METADATA_HEADER);
  if (markerIdx === -1) {
    return { coverNote: coverLetter.trim() };
  }

  const coverNote = coverLetter.slice(0, markerIdx).trim();
  const metaBlock = coverLetter
    .slice(markerIdx + METADATA_HEADER.length)
    .trim();

  const parsed: ParsedApplicationSubmission = { coverNote };
  for (const rawLine of metaBlock.split("\n")) {
    const line = rawLine.trim();
    if (line.startsWith("Telepon:")) {
      parsed.phone = line.replace("Telepon:", "").trim();
    } else if (line.startsWith("Domisili:")) {
      parsed.city = line.replace("Domisili:", "").trim();
    } else if (line.startsWith("Tautan Portofolio:")) {
      parsed.portfolioUrl = line.replace("Tautan Portofolio:", "").trim();
    } else if (line.startsWith("Berkas Portofolio:")) {
      parsed.portfolioFileLabel = line.replace("Berkas Portofolio:", "").trim();
    } else if (line.startsWith("Judul Sertifikat:")) {
      parsed.certificateTitle = line.replace("Judul Sertifikat:", "").trim();
    } else if (line.startsWith("Berkas Sertifikat:")) {
      parsed.certificateFileLabel = line.replace("Berkas Sertifikat:", "").trim();
    }
  }
  return parsed;
}
