"use client";

import { useParams, notFound } from "next/navigation";
import { isValidDashboardRole } from "@/lib/routes";
import { ApplyJobView } from "@/components/dashboard/apply-job-view";

export default function RoleApplyJobPage() {
  const params = useParams<{ role: string; id: string }>();
  const role = params?.role || "";
  const id = params?.id || "";

  if (!isValidDashboardRole(role) || role !== "user") {
    notFound();
  }

  return <ApplyJobView jobId={id} />;
}
