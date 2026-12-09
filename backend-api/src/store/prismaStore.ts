import bcrypt from "bcryptjs";
import { prisma } from "../config/prisma";
import {
  normalizeJobApplicationRequirements,
  type AdminStandards,
  type DatabaseState,
  type StoredApplication,
  type StoredCV,
  type StoredCompany,
  type StoredJob,
  type StoredProfile,
  type StoredSavedJob,
  type StoredUser,
  type UserRole,
} from "./dataStore";

export async function ensureSchemaUpgrades(): Promise<void> {
  try {
    await prisma.$executeRawUnsafe(`
      ALTER TABLE jobs
      ADD COLUMN IF NOT EXISTS application_requirements JSONB NOT NULL
      DEFAULT '{"requireCvCheck":true,"minAtsScore":0,"requirePortfolio":false,"requireCertificate":false,"documentNote":""}'::jsonb
    `);
    await prisma.$executeRawUnsafe(`
      ALTER TABLE applications
      ADD COLUMN IF NOT EXISTS applicant_phone VARCHAR(40),
      ADD COLUMN IF NOT EXISTS applicant_city VARCHAR(120),
      ADD COLUMN IF NOT EXISTS portfolio_url TEXT,
      ADD COLUMN IF NOT EXISTS portfolio_file_name VARCHAR(255),
      ADD COLUMN IF NOT EXISTS portfolio_storage_path TEXT,
      ADD COLUMN IF NOT EXISTS certificate_title VARCHAR(180),
      ADD COLUMN IF NOT EXISTS certificate_file_name VARCHAR(255),
      ADD COLUMN IF NOT EXISTS certificate_storage_path TEXT
    `);
  } catch (err) {
    console.warn("[PrismaStore] Skip auto schema upgrade warning:", err);
  }
}

function toJsonValue<T>(val: T): object {
  return JSON.parse(JSON.stringify(val)) as object;
}

function parseVectorLiteral(raw: string | null | undefined): number[] | undefined {
  if (!raw || !raw.startsWith("[")) return undefined;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map((n) => Number(n));
    }
  } catch {
    // ignore malformed vector literal
  }
  return undefined;
}

function toVectorLiteral(vec?: number[]): string | null {
  if (!Array.isArray(vec) || vec.length !== 1536) return null;
  const clean = vec.map((n) => (Number.isFinite(n) ? Number(n) : 0));
  return `[${clean.join(",")}]`;
}

type RawSkillsJson = {
  technical?: string[];
  soft?: string[];
  tools?: string[];
  contactPhone?: string;
  languages?: string[];
  interests?: string[];
};

function hydrateSkillsExtras(
  rawSkills: unknown,
  rawLangs?: unknown
): {
  skills: StoredProfile["skills"];
  contactPhone?: string;
  languages?: string[];
  interests?: string[];
} {
  const s = (rawSkills as RawSkillsJson) || {};
  const langCol = Array.isArray(rawLangs)
    ? rawLangs.map(String).filter(Boolean)
    : undefined;
  const languages =
    langCol && langCol.length > 0
      ? langCol
      : Array.isArray(s.languages) && s.languages.length > 0
      ? s.languages
      : undefined;
  return {
    skills: {
      technical: Array.isArray(s.technical) ? s.technical : [],
      soft: Array.isArray(s.soft) ? s.soft : [],
      tools: Array.isArray(s.tools) ? s.tools : [],
    },
    ...(s.contactPhone ? { contactPhone: String(s.contactPhone) } : {}),
    ...(languages ? { languages } : {}),
    ...(Array.isArray(s.interests) && s.interests.length > 0
      ? { interests: s.interests }
      : {}),
  };
}

function serializeSkillsWithExtras(p: StoredProfile): object {
  return toJsonValue({
    technical: p.skills?.technical || [],
    soft: p.skills?.soft || [],
    tools: p.skills?.tools || [],
    ...(p.contactPhone ? { contactPhone: p.contactPhone } : {}),
    ...(p.languages && p.languages.length > 0 ? { languages: p.languages } : {}),
    ...(p.interests && p.interests.length > 0 ? { interests: p.interests } : {}),
  });
}

export async function loadStateFromSupabase(
  fallbackWeeklyPipeline: DatabaseState["weeklyPipeline"]
): Promise<DatabaseState> {
  const [users, profiles, companies, jobs, cvs, applications, savedJobs, std, verificationConsents] =
    await Promise.all([
      prisma.user.findMany({ orderBy: { createdAt: "asc" } }),
      prisma.profile.findMany(),
      prisma.company.findMany({ orderBy: { createdAt: "asc" } }),
      prisma.job.findMany({ orderBy: { postedAt: "desc" } }),
      prisma.cv.findMany({
        include: { cvProfile: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.application.findMany({ orderBy: { createdAt: "desc" } }),
      prisma.savedJob.findMany({ orderBy: { createdAt: "desc" } }),
      prisma.adminStandard.findUnique({ where: { id: 1 } }),
      prisma.consent.findMany({
        where: { consentType: "email_verification_pending" },
        select: { userId: true },
      }),
    ]);

  const unverifiedUserIds = new Set(verificationConsents.map((c) => c.userId));

  // Load 1536-dim vectors via raw SQL since Prisma marks vector as Unsupported
  const [cvVecRows, jobVecRows] = await Promise.all([
    prisma.$queryRawUnsafe<Array<{ cv_id: string; vec: string | null }>>(
      `SELECT cv_id, embedding::text AS vec FROM cv_profiles WHERE embedding IS NOT NULL`
    ),
    prisma.$queryRawUnsafe<Array<{ id: string; vec: string | null }>>(
      `SELECT id, embedding::text AS vec FROM jobs WHERE embedding IS NOT NULL`
    ),
  ]);

  const cvVecMap = new Map<string, number[]>();
  for (const r of cvVecRows) {
    const parsed = parseVectorLiteral(r.vec);
    if (parsed) cvVecMap.set(r.cv_id, parsed);
  }

  const jobVecMap = new Map<string, number[]>();
  for (const r of jobVecRows) {
    const parsed = parseVectorLiteral(r.vec);
    if (parsed) jobVecMap.set(r.id, parsed);
  }

  const mappedUsers: StoredUser[] = users
    .filter((u) => !u.id.startsWith("usr-ext-"))
    .map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      passwordHash: u.passwordHash,
      role: u.role as UserRole,
      pdpConsent: u.pdpConsent,
      hasCompletedCvCheck: u.hasCompletedCvCheck,
      emailVerified: !unverifiedUserIds.has(u.id),
      createdAt: u.createdAt.toISOString(),
    }));

  const mappedProfiles: StoredProfile[] = profiles.map((p) => {
    const extra = hydrateSkillsExtras(p.skills);
    return {
      userId: p.userId,
      fullName: p.fullName,
      headline: p.headline || "",
      contactEmail: p.contactEmail || "",
      ...(extra.contactPhone ? { contactPhone: extra.contactPhone } : {}),
      city: p.city || "Indonesia",
      seniorityLevel: p.seniorityLevel || "Junior / Fresh Graduate",
      summary: p.summary || "",
      skills: extra.skills,
      ...(extra.languages ? { languages: extra.languages } : {}),
      ...(extra.interests ? { interests: extra.interests } : {}),
      experiences: (p.experiences as StoredProfile["experiences"]) || [],
      education: (p.education as StoredProfile["education"]) || [],
    };
  });

  const mappedCompanies: StoredCompany[] = companies.map((c) => ({
    id: c.id,
    ownerUserId: c.ownerUserId || "",
    companyName: c.companyName,
    industry: c.industry,
    website: c.website || "",
    city: c.city,
    keywords: c.keywords,
    description: c.description,
    nib: c.nib || "",
    npwp: c.npwp || "",
    legalityDoc: c.legalityDoc,
    pdpCompliance: c.pdpCompliance,
    status: c.status as StoredCompany["status"],
    note: c.note,
    createdAt: c.createdAt.toISOString(),
  }));

  const mappedJobs: StoredJob[] = jobs.map((j) => ({
    id: j.id,
    companyId: j.companyId || "",
    companyName: j.companyName || "",
    title: j.title,
    location: j.location,
    workType: j.workType as StoredJob["workType"],
    salaryRange: j.salaryRange || undefined,
    source: j.source as StoredJob["source"],
    externalUrl: j.applyUrl || undefined,
    description: j.description,
    requiredSkills: (j.requiredSkills as string[]) || [],
    applicationRequirements: normalizeJobApplicationRequirements(
      j.applicationRequirements
    ),
    active: j.active,
    postedAt: j.postedAt.toISOString(),
    jobEmbedding: jobVecMap.get(j.id),
  }));

  const mappedCvs: StoredCV[] = cvs.map((c) => {
    const prof = c.cvProfile;
    const dims = (prof?.dimensions as StoredCV["dimensions"]) || {
      structure: 80,
      clarity: 80,
      measurableImpact: 75,
      skillRelevance: 80,
      completeness: 80,
    };
    return {
      cvId: c.id,
      userId: c.userId,
      fileName: c.fileName || undefined,
      storedFilePath: c.filePath || undefined,
      source: c.source as StoredCV["source"],
      overallScore: prof?.overallScore ?? 80,
      dimensions: dims,
      strengths: (prof?.strengths as string[]) || [],
      weaknesses: (prof?.weaknesses as string[]) || [],
      recommendations: (prof?.recommendations as string[]) || [],
      profile: (() => {
        const extra = hydrateSkillsExtras(prof?.skills, prof?.languages);
        return {
          userId: c.userId,
          fullName: prof?.fullName || "",
          headline: prof?.headline || "",
          contactEmail: prof?.contactEmail || "",
          ...(extra.contactPhone ? { contactPhone: extra.contactPhone } : {}),
          city: prof?.city || "Indonesia",
          seniorityLevel: prof?.seniorityLevel || "Junior / Fresh Graduate",
          summary: prof?.summary || "",
          skills: extra.skills,
          ...(extra.languages ? { languages: extra.languages } : {}),
          ...(extra.interests ? { interests: extra.interests } : {}),
          experiences: (prof?.experiences as StoredProfile["experiences"]) || [],
          education: (prof?.education as StoredProfile["education"]) || [],
          portfolioProjects:
            (prof?.portfolioProjects as StoredProfile["portfolioProjects"]) ||
            undefined,
        };
      })(),
      cvTextExcerpt: c.cvTextExcerpt || "",
      cvEmbedding: cvVecMap.get(c.id),
      createdAt: c.createdAt.toISOString(),
    };
  });

  const mappedApps: StoredApplication[] = applications.map((a) => ({
    id: a.id,
    jobId: a.jobId,
    userId: a.userId,
    cvId: a.cvId || undefined,
    codeName: a.codeName,
    roleApplied: a.roleApplied || "",
    atsScore: a.atsScore,
    matchReason: a.matchReason,
    coverLetter: a.coverLetter || undefined,
    applicantPhone: a.applicantPhone || undefined,
    applicantCity: a.applicantCity || undefined,
    portfolioUrl: a.portfolioUrl || undefined,
    portfolioFileName: a.portfolioFileName || undefined,
    portfolioStoragePath: a.portfolioStoragePath || undefined,
    certificateTitle: a.certificateTitle || undefined,
    certificateFileName: a.certificateFileName || undefined,
    certificateStoragePath: a.certificateStoragePath || undefined,
    status: a.status as StoredApplication["status"],
    candidateSummary:
      (a.candidateSummary as StoredApplication["candidateSummary"]) || undefined,
    createdAt: a.createdAt.toISOString(),
  }));

  const mappedSavedJobs: StoredSavedJob[] = savedJobs.map((s) => ({
    userId: s.userId,
    jobId: s.jobId,
    createdAt: s.createdAt.toISOString(),
  }));

  const standards: AdminStandards = std
    ? {
        minAtsScore: std.minAtsScore,
        maxCvSizeMb: std.maxCvSizeMb,
        slaSeconds: std.slaSeconds,
        allowedFormat:
          std.allowedFormat === "pdf_only" ? "pdf_only" : "pdf_docx",
        blindScreeningRequired: std.blindScreeningRequired,
        requireFullLegality: std.requireFullLegality,
        retentionDays: std.retentionDays,
      }
    : {
        minAtsScore: 75,
        maxCvSizeMb: 5,
        slaSeconds: 60,
        allowedFormat: "pdf_docx",
        blindScreeningRequired: true,
        requireFullLegality: true,
        retentionDays: "90",
      };

  return {
    users: mappedUsers,
    profiles: mappedProfiles,
    cvs: mappedCvs,
    companies: mappedCompanies,
    jobs: mappedJobs,
    applications: mappedApps,
    savedJobs: mappedSavedJobs,
    standards,
    weeklyPipeline: fallbackWeeklyPipeline,
  };
}

export async function syncStateToSupabase(state: DatabaseState): Promise<void> {
  const userIds = new Set(state.users.map((u) => u.id));
  const extraApplicantUserIds = Array.from(
    new Set(
      state.applications
        .map((a) => a.userId)
        .filter((uid) => uid && !userIds.has(uid))
    )
  );
  const allUserIds = [...state.users.map((u) => u.id), ...extraApplicantUserIds];
  const validUserSet = new Set(allUserIds);
  const cvIdSet = new Set(state.cvs.map((c) => c.cvId));
  const companyIdSet = new Set(state.companies.map((c) => c.id));
  const jobIdSet = new Set(state.jobs.map((j) => j.id));
  const appIdSet = new Set(state.applications.map((a) => a.id));

  await prisma.$transaction(
    async (tx) => {
      // 1. Delete removed entities first (hard delete compliance UU PDP)
      await tx.savedJob.deleteMany({});
      await tx.application.deleteMany({
        where: { id: { notIn: Array.from(appIdSet) } },
      });
      await tx.cv.deleteMany({
        where: { id: { notIn: Array.from(cvIdSet) } },
      });
      await tx.job.deleteMany({
        where: { id: { notIn: Array.from(jobIdSet) } },
      });
      await tx.company.deleteMany({
        where: { id: { notIn: Array.from(companyIdSet) } },
      });
      await tx.profile.deleteMany({
        where: { userId: { notIn: state.profiles.map((p) => p.userId) } },
      });
      await tx.user.deleteMany({
        where: { id: { notIn: allUserIds } },
      });

      // 2. Upsert users (including external placeholder users referenced by seed applications)
      for (const u of state.users) {
        await tx.user.upsert({
          where: { id: u.id },
          update: {
            name: u.name,
            email: u.email,
            passwordHash: u.passwordHash,
            role: u.role,
            pdpConsent: u.pdpConsent,
            hasCompletedCvCheck: u.hasCompletedCvCheck,
          },
          create: {
            id: u.id,
            name: u.name,
            email: u.email,
            passwordHash: u.passwordHash,
            role: u.role,
            pdpConsent: u.pdpConsent,
            hasCompletedCvCheck: u.hasCompletedCvCheck,
            createdAt: new Date(u.createdAt),
          },
        });
      }

      if (extraApplicantUserIds.length > 0) {
        const placeholderHash = bcrypt.hashSync("pasbana-seed-locked", 10);
        for (const extId of extraApplicantUserIds) {
          await tx.user.upsert({
            where: { id: extId },
            update: {},
            create: {
              id: extId,
              name: "Kandidat Terdaftar",
              email: `${extId}@seed.pasbana.local`,
              passwordHash: placeholderHash,
              role: "jobseeker",
              pdpConsent: true,
              hasCompletedCvCheck: true,
            },
          });
        }
      }

      // 2b. Sync pending email verification flags in existing consents table (no schema migration required)
      await tx.consent.deleteMany({
        where: { consentType: "email_verification_pending" },
      });
      const pendingVerifyUsers = state.users.filter(
        (u) => u.emailVerified === false
      );
      if (pendingVerifyUsers.length > 0) {
        await tx.consent.createMany({
          data: pendingVerifyUsers.map((u) => ({
            userId: u.id,
            consentType: "email_verification_pending",
            policyVersion: "v1",
          })),
        });
      }

      // 3. Upsert profiles
      for (const p of state.profiles) {
        if (!validUserSet.has(p.userId)) continue;
        await tx.profile.upsert({
          where: { userId: p.userId },
          update: {
            fullName: p.fullName,
            headline: p.headline || null,
            contactEmail: p.contactEmail || null,
            city: p.city || null,
            seniorityLevel: p.seniorityLevel || null,
            summary: p.summary || null,
            skills: serializeSkillsWithExtras(p),
            experiences: toJsonValue(p.experiences),
            education: toJsonValue(p.education),
          },
          create: {
            userId: p.userId,
            fullName: p.fullName,
            headline: p.headline || null,
            contactEmail: p.contactEmail || null,
            city: p.city || null,
            seniorityLevel: p.seniorityLevel || null,
            summary: p.summary || null,
            skills: serializeSkillsWithExtras(p),
            experiences: toJsonValue(p.experiences),
            education: toJsonValue(p.education),
          },
        });
      }

      // 4. Upsert companies
      for (const c of state.companies) {
        const safeOwner =
          c.ownerUserId && validUserSet.has(c.ownerUserId) ? c.ownerUserId : null;
        await tx.company.upsert({
          where: { id: c.id },
          update: {
            ownerUserId: safeOwner,
            companyName: c.companyName,
            industry: c.industry,
            website: c.website || null,
            city: c.city,
            keywords: c.keywords,
            description: c.description,
            nib: c.nib || null,
            npwp: c.npwp || null,
            legalityDoc: c.legalityDoc,
            pdpCompliance: c.pdpCompliance,
            status: c.status,
            note: c.note,
          },
          create: {
            id: c.id,
            ownerUserId: safeOwner,
            companyName: c.companyName,
            industry: c.industry,
            website: c.website || null,
            city: c.city,
            keywords: c.keywords,
            description: c.description,
            nib: c.nib || null,
            npwp: c.npwp || null,
            legalityDoc: c.legalityDoc,
            pdpCompliance: c.pdpCompliance,
            status: c.status,
            note: c.note,
            createdAt: new Date(c.createdAt),
          },
        });
      }

      // 5. Upsert jobs & job embeddings
      for (const j of state.jobs) {
        const safeCompanyId =
          j.companyId && companyIdSet.has(j.companyId) ? j.companyId : null;
        await tx.job.upsert({
          where: { id: j.id },
          update: {
            source: j.source,
            companyId: safeCompanyId,
            companyName: j.companyName || null,
            title: j.title,
            description: j.description,
            requiredSkills: toJsonValue(j.requiredSkills || []),
            applicationRequirements: toJsonValue(
              normalizeJobApplicationRequirements(j.applicationRequirements)
            ),
            location: j.location,
            workType: j.workType,
            salaryRange: j.salaryRange || null,
            applyUrl: j.externalUrl || null,
            active: j.active,
            status: j.active ? "active" : "closed",
          },
          create: {
            id: j.id,
            source: j.source,
            companyId: safeCompanyId,
            companyName: j.companyName || null,
            title: j.title,
            description: j.description,
            requiredSkills: toJsonValue(j.requiredSkills || []),
            applicationRequirements: toJsonValue(
              normalizeJobApplicationRequirements(j.applicationRequirements)
            ),
            location: j.location,
            workType: j.workType,
            salaryRange: j.salaryRange || null,
            applyUrl: j.externalUrl || null,
            active: j.active,
            status: j.active ? "active" : "closed",
            postedAt: new Date(j.postedAt),
          },
        });

        const vecLit = toVectorLiteral(j.jobEmbedding);
        if (vecLit) {
          await tx.$executeRawUnsafe(
            `UPDATE jobs SET embedding = $1::vector WHERE id = $2`,
            vecLit,
            j.id
          );
        }
      }

      // 6. Upsert CVs + CvProfiles + embeddings
      for (const c of state.cvs) {
        if (!validUserSet.has(c.userId)) continue;
        await tx.cv.upsert({
          where: { id: c.cvId },
          update: {
            fileName: c.fileName || null,
            filePath: c.storedFilePath || null,
            source: c.source,
            status: "completed",
            cvTextExcerpt: c.cvTextExcerpt || null,
          },
          create: {
            id: c.cvId,
            userId: c.userId,
            fileName: c.fileName || null,
            filePath: c.storedFilePath || null,
            source: c.source,
            status: "completed",
            cvTextExcerpt: c.cvTextExcerpt || null,
            createdAt: new Date(c.createdAt),
          },
        });

        await tx.cvProfile.upsert({
          where: { cvId: c.cvId },
          update: {
            fullName: c.profile.fullName || null,
            headline: c.profile.headline || null,
            contactEmail: c.profile.contactEmail || null,
            city: c.profile.city || null,
            summary: c.profile.summary || null,
            skills: serializeSkillsWithExtras(c.profile),
            experiences: toJsonValue(c.profile.experiences),
            education: toJsonValue(c.profile.education),
            languages: toJsonValue(c.profile.languages || []),
            portfolioProjects: c.profile.portfolioProjects
              ? toJsonValue(c.profile.portfolioProjects)
              : undefined,
            seniorityLevel: c.profile.seniorityLevel || null,
            overallScore: Math.round(c.overallScore),
            dimensions: toJsonValue(c.dimensions),
            strengths: toJsonValue(c.strengths),
            weaknesses: toJsonValue(c.weaknesses),
            recommendations: toJsonValue(c.recommendations),
          },
          create: {
            cvId: c.cvId,
            fullName: c.profile.fullName || null,
            headline: c.profile.headline || null,
            contactEmail: c.profile.contactEmail || null,
            city: c.profile.city || null,
            summary: c.profile.summary || null,
            skills: serializeSkillsWithExtras(c.profile),
            experiences: toJsonValue(c.profile.experiences),
            education: toJsonValue(c.profile.education),
            languages: toJsonValue(c.profile.languages || []),
            portfolioProjects: c.profile.portfolioProjects
              ? toJsonValue(c.profile.portfolioProjects)
              : undefined,
            seniorityLevel: c.profile.seniorityLevel || null,
            overallScore: Math.round(c.overallScore),
            dimensions: toJsonValue(c.dimensions),
            strengths: toJsonValue(c.strengths),
            weaknesses: toJsonValue(c.weaknesses),
            recommendations: toJsonValue(c.recommendations),
            createdAt: new Date(c.createdAt),
          },
        });

        const vecLit = toVectorLiteral(c.cvEmbedding);
        if (vecLit) {
          await tx.$executeRawUnsafe(
            `UPDATE cv_profiles SET embedding = $1::vector WHERE cv_id = $2`,
            vecLit,
            c.cvId
          );
        }
      }

      // 7. Upsert applications
      for (const a of state.applications) {
        if (!jobIdSet.has(a.jobId) || !validUserSet.has(a.userId)) continue;
        const safeCvId = a.cvId && cvIdSet.has(a.cvId) ? a.cvId : null;
        await tx.application.upsert({
          where: { id: a.id },
          update: {
            codeName: a.codeName,
            roleApplied: a.roleApplied || null,
            atsScore: Math.round(a.atsScore),
            matchReason: a.matchReason,
            coverLetter: a.coverLetter || null,
            applicantPhone: a.applicantPhone || null,
            applicantCity: a.applicantCity || null,
            portfolioUrl: a.portfolioUrl || null,
            portfolioFileName: a.portfolioFileName || null,
            portfolioStoragePath: a.portfolioStoragePath || null,
            certificateTitle: a.certificateTitle || null,
            certificateFileName: a.certificateFileName || null,
            certificateStoragePath: a.certificateStoragePath || null,
            candidateSummary: a.candidateSummary
              ? toJsonValue(a.candidateSummary)
              : undefined,
            status: a.status,
          },
          create: {
            id: a.id,
            jobId: a.jobId,
            userId: a.userId,
            cvId: safeCvId,
            codeName: a.codeName,
            roleApplied: a.roleApplied || null,
            atsScore: Math.round(a.atsScore),
            matchReason: a.matchReason,
            coverLetter: a.coverLetter || null,
            applicantPhone: a.applicantPhone || null,
            applicantCity: a.applicantCity || null,
            portfolioUrl: a.portfolioUrl || null,
            portfolioFileName: a.portfolioFileName || null,
            portfolioStoragePath: a.portfolioStoragePath || null,
            certificateTitle: a.certificateTitle || null,
            certificateFileName: a.certificateFileName || null,
            certificateStoragePath: a.certificateStoragePath || null,
            candidateSummary: a.candidateSummary
              ? toJsonValue(a.candidateSummary)
              : undefined,
            status: a.status,
            createdAt: new Date(a.createdAt),
          },
        });
      }

      // 8. Recreate saved_jobs
      const validSaved = (state.savedJobs || []).filter(
        (s) => validUserSet.has(s.userId) && jobIdSet.has(s.jobId)
      );
      if (validSaved.length > 0) {
        await tx.savedJob.createMany({
          data: validSaved.map((s) => ({
            userId: s.userId,
            jobId: s.jobId,
            createdAt: new Date(s.createdAt),
          })),
          skipDuplicates: true,
        });
      }

      // 9. Upsert admin standards singleton (id=1)
      await tx.adminStandard.upsert({
        where: { id: 1 },
        update: {
          minAtsScore: state.standards.minAtsScore,
          maxCvSizeMb: state.standards.maxCvSizeMb,
          slaSeconds: state.standards.slaSeconds,
          allowedFormat: state.standards.allowedFormat,
          blindScreeningRequired: state.standards.blindScreeningRequired,
          requireFullLegality: state.standards.requireFullLegality,
          retentionDays: state.standards.retentionDays,
        },
        create: {
          id: 1,
          minAtsScore: state.standards.minAtsScore,
          maxCvSizeMb: state.standards.maxCvSizeMb,
          slaSeconds: state.standards.slaSeconds,
          allowedFormat: state.standards.allowedFormat,
          blindScreeningRequired: state.standards.blindScreeningRequired,
          requireFullLegality: state.standards.requireFullLegality,
          retentionDays: state.standards.retentionDays,
        },
      });
    },
    { maxWait: 10000, timeout: 30000 }
  );
}
