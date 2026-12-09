"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { getDashboardBasePath } from "@/lib/routes";

export default function LegacyApplyRedirectPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const jobId = params?.id || "";

  useEffect(() => {
    const user = api.getSessionUser();
    const targetDashboardApply = `/user/dashboard/lowongan/apply/${encodeURIComponent(jobId)}`;
    if (!user) {
      router.replace(`/login?next=${encodeURIComponent(targetDashboardApply)}`);
      return;
    }
    if (user.role !== "jobseeker") {
      router.replace(getDashboardBasePath(user.role));
      return;
    }
    router.replace(targetDashboardApply);
  }, [jobId, router]);

  return (
    <main className="min-h-[60vh] flex items-center justify-center gap-2 text-sm font-bold text-[#0f2c56]">
      <Loader2 className="w-4 h-4 animate-spin" />
      <span>Mengarahkan ke halaman lamaran dashboard...</span>
    </main>
  );
}
