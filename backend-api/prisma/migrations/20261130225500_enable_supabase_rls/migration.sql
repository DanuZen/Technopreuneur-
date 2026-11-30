-- Aktifkan Row-Level Security (RLS) pada seluruh tabel inti di Supabase
-- agar akses publik via PostgREST (anon key) terkunci dan terisolasi per user/role,
-- sementara backend API (role postgres / service) tetap beroperasi penuh.

ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "consents" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "profiles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "cvs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "cv_profiles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "companies" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "jobs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "applications" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "saved_jobs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "matches" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ai_usage_logs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "admin_standards" ENABLE ROW LEVEL SECURITY;

-- Kebijakan isolasi akses saat diakses melalui Supabase Auth JWT
DROP POLICY IF EXISTS "users_self_access" ON "users";
CREATE POLICY "users_self_access" ON "users"
  FOR ALL USING (auth.uid()::text = id);

DROP POLICY IF EXISTS "profiles_self_access" ON "profiles";
CREATE POLICY "profiles_self_access" ON "profiles"
  FOR ALL USING (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "cvs_owner_access" ON "cvs";
CREATE POLICY "cvs_owner_access" ON "cvs"
  FOR ALL USING (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "cv_profiles_owner_access" ON "cv_profiles";
CREATE POLICY "cv_profiles_owner_access" ON "cv_profiles"
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM "cvs" c WHERE c.id = cv_id AND c.user_id = auth.uid()::text
    )
  );

DROP POLICY IF EXISTS "saved_jobs_owner_access" ON "saved_jobs";
CREATE POLICY "saved_jobs_owner_access" ON "saved_jobs"
  FOR ALL USING (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "applications_owner_or_employer_read" ON "applications";
CREATE POLICY "applications_owner_or_employer_read" ON "applications"
  FOR SELECT USING (
    auth.uid()::text = user_id
    OR EXISTS (
      SELECT 1
      FROM "jobs" j
      JOIN "companies" co ON co.id = j.company_id
      WHERE j.id = job_id AND co.owner_user_id = auth.uid()::text
    )
  );

DROP POLICY IF EXISTS "companies_public_verified_read" ON "companies";
CREATE POLICY "companies_public_verified_read" ON "companies"
  FOR SELECT USING (audit_status = 'verified' OR auth.uid()::text = owner_user_id);

DROP POLICY IF EXISTS "jobs_public_active_read" ON "jobs";
CREATE POLICY "jobs_public_active_read" ON "jobs"
  FOR SELECT USING (active = true);
