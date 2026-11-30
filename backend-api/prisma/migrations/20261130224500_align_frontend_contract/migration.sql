-- Align Supabase tables with frontend TypeScript contract
ALTER TABLE "companies" RENAME COLUMN "name" TO "company_name";

ALTER TABLE "jobs" DROP COLUMN IF EXISTS "salary_min";
ALTER TABLE "jobs" DROP COLUMN IF EXISTS "salary_max";
ALTER TABLE "jobs" ADD COLUMN IF NOT EXISTS "salary_range" VARCHAR(100);
ALTER TABLE "jobs" ADD COLUMN IF NOT EXISTS "active" BOOLEAN NOT NULL DEFAULT true;

CREATE INDEX IF NOT EXISTS "jobs_active_idx" ON "jobs"("active");
