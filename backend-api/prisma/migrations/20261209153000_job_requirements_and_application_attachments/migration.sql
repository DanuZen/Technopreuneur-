-- AlterTable jobs: store per-job application requirements (Wajib Cek CV, min ATS score, portfolio/certificate flags)
ALTER TABLE "jobs"
ADD COLUMN IF NOT EXISTS "application_requirements" JSONB NOT NULL DEFAULT '{"requireCvCheck":true,"minAtsScore":0,"requirePortfolio":false,"requireCertificate":false,"documentNote":""}';

-- AlterTable applications: store structured applicant contact info & portfolio/certificate attachment metadata
ALTER TABLE "applications"
ADD COLUMN IF NOT EXISTS "applicant_phone" VARCHAR(40),
ADD COLUMN IF NOT EXISTS "applicant_city" VARCHAR(120),
ADD COLUMN IF NOT EXISTS "portfolio_url" TEXT,
ADD COLUMN IF NOT EXISTS "portfolio_file_name" VARCHAR(255),
ADD COLUMN IF NOT EXISTS "portfolio_storage_path" TEXT,
ADD COLUMN IF NOT EXISTS "certificate_title" VARCHAR(180),
ADD COLUMN IF NOT EXISTS "certificate_file_name" VARCHAR(255),
ADD COLUMN IF NOT EXISTS "certificate_storage_path" TEXT;
