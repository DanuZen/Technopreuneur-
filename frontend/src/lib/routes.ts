import { UserRole } from "@/types";

export type DashboardRoleSegment = "user" | "company" | "admin";

export function isValidDashboardRole(role: string): role is DashboardRoleSegment {
  return role === "user" || role === "company" || role === "admin";
}

export function getRoleSegment(role?: UserRole | string | null): DashboardRoleSegment {
  if (role === "employer" || role === "company") return "company";
  if (role === "admin") return "admin";
  return "user";
}

export function getDashboardBasePath(role?: UserRole | string | null): string {
  return `/${getRoleSegment(role)}/dashboard`;
}

const ROLE_DASHBOARD_PATTERN = /^\/(user|company|admin)\/dashboard(\/|$)/;

export function isRoleDashboardPath(pathname: string): boolean {
  return ROLE_DASHBOARD_PATTERN.test(pathname);
}

export function getRoleFromPathname(pathname: string): DashboardRoleSegment {
  const match = pathname.match(ROLE_DASHBOARD_PATTERN);
  if (match && isValidDashboardRole(match[1])) {
    return match[1];
  }
  return "user";
}

/**
 * Memeriksa sesi lokal (cm_token & cm_user.role) untuk rute /[role]/dashboard.
 * Mengembalikan URL tujuan redirect jika tidak terautentikasi atau role tidak sesuai,
 * atau null bila akses diizinkan.
 */
export function getDashboardAuthRedirect(pathname: string): string | null {
  if (!isRoleDashboardPath(pathname) || typeof window === "undefined") {
    return null;
  }

  try {
    const token = localStorage.getItem("cm_token");
    const rawUser = localStorage.getItem("cm_user");
    if (!token || !rawUser) {
      const targetSegment = getRoleFromPathname(pathname);
      return targetSegment === "user"
        ? `/login?next=${encodeURIComponent(pathname)}`
        : "/login";
    }

    const parsed = JSON.parse(rawUser) as { role?: string } | null;
    if (!parsed || typeof parsed.role !== "string" || !parsed.role.trim()) {
      return "/login";
    }

    const expectedSegment = getRoleSegment(parsed.role);
    const currentSegment = getRoleFromPathname(pathname);
    if (expectedSegment !== currentSegment) {
      return getDashboardBasePath(parsed.role);
    }

    return null;
  } catch {
    return "/login";
  }
}

