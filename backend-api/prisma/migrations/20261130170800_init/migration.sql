CREATE EXTENSION IF NOT EXISTS vector;

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "users" (
    "id" VARCHAR(64) NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "email" VARCHAR(180) NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" VARCHAR(20) NOT NULL,
    "pdp_consent" BOOLEAN NOT NULL DEFAULT true,
    "has_completed_cv_check" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "consents" (
    "id" VARCHAR(64) NOT NULL,
    "user_id" VARCHAR(64) NOT NULL,
    "consent_type" VARCHAR(80) NOT NULL,
    "policy_version" VARCHAR(80) NOT NULL,
    "accepted_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "consents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profiles" (
    "user_id" VARCHAR(64) NOT NULL,
    "full_name" VARCHAR(150) NOT NULL,
    "headline" VARCHAR(180),
    "contact_email" VARCHAR(180),
    "city" VARCHAR(120),
    "seniority_level" VARCHAR(80),
    "summary" TEXT,
    "skills" JSONB NOT NULL DEFAULT '{"technical":[],"soft":[],"tools":[]}',
    "experiences" JSONB NOT NULL DEFAULT '[]',
    "education" JSONB NOT NULL DEFAULT '[]',
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "profiles_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "cvs" (
    "id" VARCHAR(64) NOT NULL,
    "user_id" VARCHAR(64) NOT NULL,
    "file_name" VARCHAR(255),
    "file_path" TEXT,
    "source" VARCHAR(20) NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'uploaded',
    "cv_text_excerpt" TEXT,
    "uploaded_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "cvs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cv_profiles" (
    "id" VARCHAR(64) NOT NULL,
    "cv_id" VARCHAR(64) NOT NULL,
    "full_name" VARCHAR(150),
    "headline" VARCHAR(180),
    "contact_email" VARCHAR(180),
    "city" VARCHAR(120),
    "summary" TEXT,
    "skills" JSONB NOT NULL DEFAULT '{"technical":[],"soft":[],"tools":[]}',
    "experiences" JSONB NOT NULL DEFAULT '[]',
    "education" JSONB NOT NULL DEFAULT '[]',
    "portfolio_projects" JSONB,
    "seniority" VARCHAR(80),
    "target_field" VARCHAR(120),
    "languages" JSONB NOT NULL DEFAULT '[]',
    "score" INTEGER NOT NULL,
    "score_breakdown" JSONB NOT NULL,
    "strengths" JSONB NOT NULL DEFAULT '[]',
    "weaknesses" JSONB NOT NULL DEFAULT '[]',
    "suggestions" JSONB,
    "verified_by_user" BOOLEAN NOT NULL DEFAULT false,
    "embedding" vector(1536),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cv_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "companies" (
    "id" VARCHAR(64) NOT NULL,
    "owner_user_id" VARCHAR(64),
    "name" VARCHAR(180) NOT NULL,
    "industry" VARCHAR(150) NOT NULL,
    "website" VARCHAR(255),
    "city" VARCHAR(120) NOT NULL,
    "keywords" TEXT NOT NULL DEFAULT '',
    "description" TEXT NOT NULL DEFAULT '',
    "logo_url" TEXT,
    "nib" VARCHAR(64),
    "npwp" VARCHAR(64),
    "legality_doc" VARCHAR(180) NOT NULL DEFAULT 'Menunggu Verifikasi NIB & NPWP',
    "pdp_compliance" VARCHAR(180) NOT NULL DEFAULT 'Persetujuan UU PDP Tercatat',
    "audit_status" VARCHAR(20) NOT NULL DEFAULT 'pending',
    "audit_note" TEXT NOT NULL DEFAULT '',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "companies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "jobs" (
    "id" VARCHAR(64) NOT NULL,
    "source" VARCHAR(20) NOT NULL DEFAULT 'internal',
    "external_id" VARCHAR(180),
    "company_id" VARCHAR(64),
    "company_name" VARCHAR(180),
    "title" VARCHAR(200) NOT NULL,
    "description" TEXT NOT NULL,
    "skills_required" JSONB NOT NULL DEFAULT '[]',
    "location" VARCHAR(150) NOT NULL,
    "work_type" VARCHAR(30) NOT NULL DEFAULT 'full-time',
    "salary_min" DECIMAL(12,2),
    "salary_max" DECIMAL(12,2),
    "apply_url" TEXT,
    "status" VARCHAR(20) NOT NULL DEFAULT 'active',
    "embedding" vector(1536),
    "posted_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(6),

    CONSTRAINT "jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "applications" (
    "id" VARCHAR(64) NOT NULL,
    "job_id" VARCHAR(64) NOT NULL,
    "user_id" VARCHAR(64) NOT NULL,
    "cv_id" VARCHAR(64),
    "code_name" VARCHAR(64) NOT NULL,
    "role_applied" VARCHAR(180),
    "ats_score" INTEGER NOT NULL DEFAULT 80,
    "match_score" INTEGER,
    "match_reason" TEXT NOT NULL DEFAULT '',
    "cover_letter" TEXT,
    "candidate_summary" JSONB,
    "status" VARCHAR(20) NOT NULL DEFAULT 'submitted',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "saved_jobs" (
    "user_id" VARCHAR(64) NOT NULL,
    "job_id" VARCHAR(64) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saved_jobs_pkey" PRIMARY KEY ("user_id","job_id")
);

-- CreateTable
CREATE TABLE "matches" (
    "id" VARCHAR(64) NOT NULL,
    "cv_profile_id" VARCHAR(64) NOT NULL,
    "job_id" VARCHAR(64) NOT NULL,
    "vector_score" DOUBLE PRECISION,
    "llm_score" INTEGER,
    "reasons" JSONB NOT NULL DEFAULT '[]',
    "missing_skills" JSONB NOT NULL DEFAULT '[]',
    "verdict" VARCHAR(40),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "matches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_usage_logs" (
    "id" VARCHAR(64) NOT NULL,
    "user_id" VARCHAR(64) NOT NULL,
    "feature" VARCHAR(40) NOT NULL,
    "tokens_prompt" INTEGER NOT NULL DEFAULT 0,
    "tokens_completion" INTEGER NOT NULL DEFAULT 0,
    "quota_used_tokens" INTEGER NOT NULL DEFAULT 0,
    "cost" DECIMAL(12,6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_usage_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_standards" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "min_ats_score" INTEGER NOT NULL DEFAULT 75,
    "max_cv_size_mb" INTEGER NOT NULL DEFAULT 5,
    "sla_seconds" INTEGER NOT NULL DEFAULT 60,
    "allowed_format" VARCHAR(20) NOT NULL DEFAULT 'pdf_docx',
    "blind_screening_required" BOOLEAN NOT NULL DEFAULT true,
    "require_full_legality" BOOLEAN NOT NULL DEFAULT true,
    "retention_days" VARCHAR(20) NOT NULL DEFAULT '90',
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_standards_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "consents_user_id_idx" ON "consents"("user_id");

-- CreateIndex
CREATE INDEX "cvs_user_id_idx" ON "cvs"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "cv_profiles_cv_id_key" ON "cv_profiles"("cv_id");

-- CreateIndex
CREATE INDEX "companies_owner_user_id_idx" ON "companies"("owner_user_id");

-- CreateIndex
CREATE INDEX "jobs_status_expires_at_idx" ON "jobs"("status", "expires_at");

-- CreateIndex
CREATE INDEX "jobs_company_id_idx" ON "jobs"("company_id");

-- CreateIndex
CREATE UNIQUE INDEX "jobs_source_external_id_key" ON "jobs"("source", "external_id");

-- CreateIndex
CREATE INDEX "applications_job_id_idx" ON "applications"("job_id");

-- CreateIndex
CREATE INDEX "applications_user_id_idx" ON "applications"("user_id");

-- CreateIndex
CREATE INDEX "applications_cv_id_idx" ON "applications"("cv_id");

-- CreateIndex
CREATE INDEX "matches_cv_profile_id_idx" ON "matches"("cv_profile_id");

-- CreateIndex
CREATE INDEX "matches_job_id_idx" ON "matches"("job_id");

-- CreateIndex
CREATE INDEX "ai_usage_logs_user_id_created_at_idx" ON "ai_usage_logs"("user_id", "created_at");

-- AddForeignKey
ALTER TABLE "consents" ADD CONSTRAINT "consents_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cvs" ADD CONSTRAINT "cvs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cv_profiles" ADD CONSTRAINT "cv_profiles_cv_id_fkey" FOREIGN KEY ("cv_id") REFERENCES "cvs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "companies" ADD CONSTRAINT "companies_owner_user_id_fkey" FOREIGN KEY ("owner_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "applications" ADD CONSTRAINT "applications_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "applications" ADD CONSTRAINT "applications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "applications" ADD CONSTRAINT "applications_cv_id_fkey" FOREIGN KEY ("cv_id") REFERENCES "cvs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_jobs" ADD CONSTRAINT "saved_jobs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_jobs" ADD CONSTRAINT "saved_jobs_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "matches" ADD CONSTRAINT "matches_cv_profile_id_fkey" FOREIGN KEY ("cv_profile_id") REFERENCES "cv_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "matches" ADD CONSTRAINT "matches_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_usage_logs" ADD CONSTRAINT "ai_usage_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;


ALTER TABLE "users"
  ADD CONSTRAINT "users_role_check"
  CHECK ("role" IN ('jobseeker', 'employer', 'admin'));

ALTER TABLE "cvs"
  ADD CONSTRAINT "cvs_source_check"
  CHECK ("source" IN ('upload', 'onboarding'));

ALTER TABLE "cvs"
  ADD CONSTRAINT "cvs_status_check"
  CHECK ("status" IN ('uploaded', 'processing', 'completed', 'failed'));

ALTER TABLE "companies"
  ADD CONSTRAINT "companies_audit_status_check"
  CHECK ("audit_status" IN ('verified', 'pending', 'incomplete'));

ALTER TABLE "jobs"
  ADD CONSTRAINT "jobs_source_check"
  CHECK ("source" IN ('internal', 'jooble', 'karirhub'));

ALTER TABLE "jobs"
  ADD CONSTRAINT "jobs_status_check"
  CHECK ("status" IN ('draft', 'pending', 'active', 'closed', 'rejected'));

ALTER TABLE "applications"
  ADD CONSTRAINT "applications_status_check"
  CHECK ("status" IN ('submitted', 'reviewed', 'shortlisted', 'rejected'));

ALTER TABLE "matches"
  ADD CONSTRAINT "matches_verdict_check"
  CHECK ("verdict" IN ('sangat_cocok', 'cocok', 'cukup', 'kurang_cocok'));

ALTER TABLE "admin_standards"
  ADD CONSTRAINT "admin_standards_singleton_check"
  CHECK ("id" = 1);

-- hnsw index for vector retrieval
CREATE INDEX "jobs_embedding_hnsw_idx" ON "jobs" USING hnsw ("embedding" vector_cosine_ops);
