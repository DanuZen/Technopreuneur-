"use client";

import React, { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { DashboardPageSkeleton } from "@/components/ui/dashboard-skeleton";
import {
  isRoleDashboardPath,
  getDashboardAuthRedirect,
} from "@/lib/routes";
import { api } from "@/lib/api";

/**
 * Menjaga seluruh halaman di bawah /[role]/dashboard agar tidak merender konten
 * maupun memicu fetch data sebelum sesi lokal & kecocokan role terverifikasi.
 */
export default function RoleDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [authorizedPath, setAuthorizedPath] = useState<string | null>(null);
  const requiresGuard = isRoleDashboardPath(pathname);

  useEffect(() => {
    if (!requiresGuard) return;

    const redirectTarget = getDashboardAuthRedirect(pathname);
    if (redirectTarget) {
      setAuthorizedPath(null);
      router.replace(redirectTarget);
      return;
    }

    setAuthorizedPath(pathname);
    api.getMe().catch(() => {});
  }, [pathname, requiresGuard, router]);

  if (requiresGuard && authorizedPath !== pathname) {
    return <DashboardPageSkeleton />;
  }

  return <>{children}</>;
}
