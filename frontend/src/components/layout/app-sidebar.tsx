"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  FileCheck,
  Briefcase,
  Home,
  FileText,
  FileSpreadsheet,
  Building2,
  ShieldCheck,
  Users,
  MessageSquareText,
  User as UserIcon,
  LogOut,
  Sparkles,
  Compass,
  HelpCircle,
  LayoutDashboard,
} from "lucide-react";
import { User } from "@/types";
import { api } from "@/lib/api";
import { getRoleFromPathname, getDashboardBasePath, getRoleSegment } from "@/lib/routes";
import { UserProfilePopup } from "./user-profile-popup";

const PUBLIC_LANDING_SLIDES = [
  { label: "Beranda", href: "/", slide: 0, icon: Home },
  { label: "Pemeriksa Format ATS", href: "/#fitur", slide: 1, icon: FileCheck },
  { label: "Persiapan Karir", href: "/#persiapan", slide: 2, icon: Compass },
  { label: "Asisten Kalimat Aktif", href: "/#asisten", slide: 3, icon: MessageSquareText },
  { label: "Fitur & Prinsip", href: "/#prinsip", slide: 4, icon: Sparkles },
  { label: "Cara Kerja Otomatis", href: "/#cara-kerja", slide: 5, icon: FileSpreadsheet },
  { label: "Lowongan Aktif", href: "/#lowongan", slide: 6, icon: Briefcase },
  { label: "Pertanyaan Umum", href: "/#mulai", slide: 7, icon: HelpCircle },
];

export interface ItemRiwayatEvaluasi {
  id: string;
  judul: string;
  skor: number;
  tanggal: string;
}

interface AppSidebarProps {
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  isDesktopCollapsed: boolean;
  onToggleDesktopCollapse: () => void;
  variant?: "dashboard" | "public";
}

export function AppSidebar({
  isMobileOpen,
  onCloseMobile,
  isDesktopCollapsed,
  onToggleDesktopCollapse,
  variant = "dashboard",
}: AppSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [userRole, setUserRole] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profilePopupOpen, setProfilePopupOpen] = useState(false);
  const [activeLandingSlide, setActiveLandingSlide] = useState<number>(0);

  useEffect(() => {
    const handleActiveSlide = (e: Event) => {
      const customEvent = e as CustomEvent<number>;
      if (typeof customEvent.detail === "number") {
        setActiveLandingSlide(customEvent.detail);
      }
    };
    window.addEventListener("pasbana:activeSlide", handleActiveSlide);
    return () => window.removeEventListener("pasbana:activeSlide", handleActiveSlide);
  }, []);

  const handlePublicSlideClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string,
    slide: number
  ) => {
    onCloseMobile();
    if (pathname === "/") {
      e.preventDefault();
      if (slide === 0) {
        window.history.replaceState(null, "", "/");
      } else {
        window.history.replaceState(null, "", href);
      }
      window.dispatchEvent(new CustomEvent("pasbana:slide", { detail: slide }));
    }
  };

  useEffect(() => {
    try {
      const storedUser = localStorage.getItem("cm_user");
      if (storedUser) {
        const parsed = JSON.parse(storedUser);
        setUser(parsed);
        if (parsed?.role) setUserRole(parsed.role);
      } else {
        setUser(null);
      }
    } catch {
      // ignore
    }
  }, [pathname]);

  const handleLogout = () => {
    api.removeToken();
    setUser(null);
    onCloseMobile();
    router.push("/login");
  };

  const roleInUrl = /^\/(user|company|admin)\/dashboard(\/|$)/.test(pathname)
    ? getRoleFromPathname(pathname)
    : null;
  const activeRole = roleInUrl || getRoleSegment(userRole);
  const baseDashboardPath = roleInUrl
    ? `/${roleInUrl}/dashboard`
    : getDashboardBasePath(userRole);

  const navLinks =
    activeRole === "company"
      ? [
          {
            label: "Beranda Perusahaan",
            href: baseDashboardPath,
            icon: Building2,
            desc: "Ringkasan rekrutmen & kandidat",
            isActive: pathname === baseDashboardPath,
          },
          {
            label: "Kelola Lowongan",
            href: `${baseDashboardPath}/lowongan`,
            icon: Briefcase,
            desc: "Pasang & kelola posisi aktif",
            isActive: pathname.startsWith(`${baseDashboardPath}/lowongan`),
          },
          {
            label: "Seleksi Kandidat",
            href: `${baseDashboardPath}/evaluasi`,
            icon: Users,
            desc: "Tinjau skor ATS pelamar",
            isActive: pathname.startsWith(`${baseDashboardPath}/evaluasi`),
          },
          {
            label: "Profil Perusahaan",
            href: `${baseDashboardPath}/dokumen`,
            icon: FileText,
            desc: "Identitas & standar mitra",
            isActive:
              pathname.startsWith(`${baseDashboardPath}/dokumen`) ||
              pathname.startsWith(`${baseDashboardPath}/onboarding`),
          },
        ]
      : activeRole === "admin"
      ? [
          {
            label: "Ringkasan Sistem",
            href: baseDashboardPath,
            icon: ShieldCheck,
            desc: "Jumlah jobseeker, company & mitra",
            isActive: pathname === baseDashboardPath,
          },
          {
            label: "Monitoring Mitra",
            href: `${baseDashboardPath}/lowongan`,
            icon: Building2,
            desc: "Pantau company calon mitra",
            isActive: pathname.startsWith(`${baseDashboardPath}/lowongan`),
          },
          {
            label: "Standarisasi Platform",
            href: `${baseDashboardPath}/evaluasi`,
            icon: FileCheck,
            desc: "Atur standar ATS & kepatuhan",
            isActive: pathname.startsWith(`${baseDashboardPath}/evaluasi`),
          },
          {
            label: "Laporan Ekosistem",
            href: `${baseDashboardPath}/dokumen`,
            icon: FileSpreadsheet,
            desc: "Ringkasan eksekutif & kepatuhan",
            isActive:
              pathname.startsWith(`${baseDashboardPath}/dokumen`) ||
              pathname.startsWith(`${baseDashboardPath}/onboarding`),
          },
        ]
      : [
          {
            label: "Evaluasi CV",
            href: `${baseDashboardPath}/evaluasi`,
            icon: FileCheck,
            desc: "Unggah berkas PDF / DOCX",
            isActive:
              pathname === baseDashboardPath ||
              pathname === "/dashboard" ||
              pathname.startsWith(`${baseDashboardPath}/evaluasi`) ||
              pathname.startsWith(`${baseDashboardPath}/onboarding`) ||
              pathname === "/evaluate" ||
              pathname === "/onboarding",
          },
          {
            label: "Hasil Evaluasi",
            href: `${baseDashboardPath}/hasil-evaluasi`,
            icon: MessageSquareText,
            desc: "Skor 5 dimensi & konsultasi AI",
            isActive:
              pathname.startsWith(`${baseDashboardPath}/hasil-evaluasi`) ||
              pathname.startsWith(`${baseDashboardPath}/riwayat`),
          },
          {
            label: "Dokumen CV ATS",
            href: `${baseDashboardPath}/dokumen`,
            icon: FileText,
            desc: "Pratinjau & cetak CV standar ATS",
            isActive:
              pathname.startsWith(`${baseDashboardPath}/dokumen`) ||
              pathname.startsWith("/dashboard/dokumen"),
          },
          {
            label: "Lowongan Cocok",
            href: `${baseDashboardPath}/lowongan`,
            icon: Briefcase,
            desc: "Rekomendasi karir di dashboard",
            isActive:
              pathname.startsWith(`${baseDashboardPath}/lowongan`) ||
              pathname.startsWith("/dashboard/lowongan"),
          },
        ];

  return (
    <>
      {/* Sidebar Container (Reveal pattern on mobile: sits on left canvas as main page steps back) */}
      <aside
        aria-label="Navigasi aplikasi dan riwayat evaluasi"
        className={`fixed top-0 bottom-0 left-0 z-10 flex shrink-0 flex-col bg-[#edf2f9] text-primary overflow-hidden ${
          variant === "public" ? "lg:hidden" : "lg:static lg:z-auto"
        } transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isMobileOpen
            ? "translate-x-0 scale-100 opacity-100 pointer-events-auto"
            : "-translate-x-8 scale-[0.96] opacity-0 pointer-events-none lg:translate-x-0 lg:scale-100 lg:opacity-100 lg:pointer-events-auto"
        } ${isDesktopCollapsed ? "lg:w-[72px]" : "lg:w-[310px]"} w-[232px] sm:w-[256px]`}
      >
        <div className="relative h-full w-full overflow-hidden flex flex-col justify-between">
          {/* ============================================================= */}
          {/* DESKTOP RAIL MODE (Tampil saat isDesktopCollapsed = true) */}
          {/* ============================================================= */}
          <div
            className={`hidden lg:flex absolute inset-0 flex-col items-center justify-between py-3 px-1.5 transition-opacity duration-200 ${
              isDesktopCollapsed
                ? "opacity-100 pointer-events-auto"
                : "opacity-0 pointer-events-none"
            }`}
          >
            {/* Top Rail: Logo, Plus Button, Nav Icons */}
            <div className="flex flex-col items-center gap-2.5 w-full">
              {/* Logo icon button (click to expand) */}
              <button
                type="button"
                onClick={onToggleDesktopCollapse}
                className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white hover:bg-blue-50 shadow-xs transition-transform hover:scale-105"
                title="Buka panel samping Pasbana"
                aria-label="Buka panel samping"
              >
                <div className="relative w-6 h-6 flex items-center justify-center">
                  <Image
                    src="/logo-navy.webp"
                    alt="Pasbana"
                    width={24}
                    height={24}
                    className="object-contain"
                  />
                </div>
              </button>

              {/* Quick Nav Icons */}
              <div className="w-full flex flex-col items-center gap-1.5 pt-2">
                {navLinks.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`morph-pill flex h-10 w-10 items-center justify-center rounded-xl ${
                        item.isActive
                          ? "bg-[#0f2c56] text-white shadow-xs font-bold rounded-full"
                          : "text-slate-600 hover:text-primary hover:bg-white/80"
                      }`}
                      title={`${item.label}: ${item.desc}`}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Bottom Rail: Back to Home */}
            <div className="flex flex-col items-center gap-2 pb-2">
              <Link
                href="/"
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ce2731] hover:bg-[#b01e27] text-white transition-colors"
                title="Kembali ke Beranda"
                aria-label="Kembali ke Beranda"
              >
                <Home className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* ============================================================= */}
          {/* FULL EXPANDED SIDEBAR (Tampil saat isDesktopCollapsed = false) */}
          {/* ============================================================= */}
          <div
            className={`flex flex-col h-full w-full lg:w-[310px] lg:min-w-[310px] transition-opacity duration-200 ${
              isDesktopCollapsed
                ? "lg:opacity-0 lg:pointer-events-none"
                : "opacity-100 pointer-events-auto"
            }`}
          >
            {/* Header: Centered Brand Logo (click to collapse/close sidebar) */}
            <div className="relative shrink-0 px-5 pt-5 pb-3.5 bg-[#edf2f9] border-b border-slate-200/70">
              <div className="flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => {
                    if (window.innerWidth < 1024) {
                      onCloseMobile();
                    } else {
                      onToggleDesktopCollapse();
                    }
                  }}
                  className="flex items-center justify-center group cursor-pointer"
                  aria-label="Tutup atau lipat panel samping"
                  title="Lipat panel samping"
                >
                  <Image
                    src="/logo-text-navy.webp"
                    alt="Pasbana - Kerja Pas, Karir Naik Class"
                    width={168}
                    height={56}
                    className="h-10 sm:h-11 w-auto object-contain group-hover:scale-105 transition-transform"
                  />
                </button>
              </div>
            </div>

            {/* Scrollable Middle Body: Navigation & Evaluation History */}
            <div className="flex-1 min-h-0 overflow-y-auto scrollbar-none px-4 py-3.5 space-y-4">
              {variant === "public" ? (
                <>
                  <div className="space-y-1">
                    <p className="px-2.5 pb-1 text-[10px] font-mono uppercase tracking-wider text-slate-500 font-bold">
                      Seksi Beranda
                    </p>
                    {PUBLIC_LANDING_SLIDES.map((item) => {
                      const Icon = item.icon;
                      const isActive =
                        pathname === "/" && activeLandingSlide === item.slide;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={(e) =>
                            handlePublicSlideClick(e, item.href, item.slide)
                          }
                          className={`flex items-center gap-2.5 min-h-[38px] px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                            isActive
                              ? "bg-[#0f2c56] text-white"
                              : "text-slate-700 hover:bg-white hover:text-[#0f2c56]"
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span className="truncate leading-tight">{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>

                  <div className="space-y-1 pt-2 border-t border-slate-200/80">
                    <p className="px-2.5 pb-1 text-[10px] font-mono uppercase tracking-wider text-slate-500 font-bold">
                      Eksplorasi
                    </p>
                    <Link
                      href="/jobs"
                      onClick={onCloseMobile}
                      className={`flex items-center gap-2.5 min-h-[38px] px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                        pathname === "/jobs"
                          ? "bg-[#0f2c56] text-white"
                          : "text-slate-700 hover:bg-white hover:text-[#0f2c56]"
                      }`}
                    >
                      <Briefcase className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="truncate leading-tight">Pencocokan AI</span>
                    </Link>
                    <Link
                      href="/about"
                      onClick={onCloseMobile}
                      className={`flex items-center gap-2.5 min-h-[38px] px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                        pathname === "/about"
                          ? "bg-[#0f2c56] text-white"
                          : "text-slate-700 hover:bg-white hover:text-[#0f2c56]"
                      }`}
                    >
                      <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="truncate leading-tight">Tentang Kami</span>
                    </Link>
                  </div>
                </>
              ) : (
                /* Navigation Menu */
                <div className="space-y-1.5">
                  <p className="px-2.5 pb-1 text-[11px] font-mono uppercase tracking-wider text-slate-500 font-bold">
                    Menu Utama
                  </p>
                  {navLinks.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={onCloseMobile}
                        className={`flex items-center gap-3 min-h-[44px] px-3.5 py-2.5 rounded-xl text-[13px] font-semibold transition-all ${
                          item.isActive
                            ? "bg-[#0f2c56] text-white"
                            : "text-slate-700 hover:bg-white hover:text-[#0f2c56]"
                        }`}
                      >
                        <Icon className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                        <div className="flex-1 min-w-0">
                          <p className="truncate leading-tight">{item.label}</p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Bottom Pinned Footer: Mobile Account Section (< lg) + Primary CTA */}
            <div className="shrink-0 p-3.5 sm:p-4 border-t border-slate-200/80 bg-[#edf2f9] space-y-2">
              {/* Mobile Account Card (Moved from AppHeader/Navbar on mobile < lg) */}
              <div className="lg:hidden">
                {user ? (
                  <div className="p-2.5 rounded-2xl bg-white border border-slate-200/90 space-y-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-[#0f2c56] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                        {user.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-extrabold text-[#0f2c56] truncate">
                          {user.name}
                        </p>
                        <p className="text-[10px] text-slate-500 truncate">
                          {user.email || "Akun Terverifikasi"}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => {
                          onCloseMobile();
                          setProfilePopupOpen(true);
                        }}
                        className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-[#edf2f9] hover:bg-[#0f2c56] text-[#0f2c56] hover:text-white text-[11px] font-bold transition-colors cursor-pointer"
                      >
                        <UserIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>Profil</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-slate-100 hover:bg-[#ce2731] text-[#ce2731] hover:text-white text-[11px] font-bold transition-colors cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5 shrink-0" />
                        <span>Keluar</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-1.5">
                    <Link
                      href="/login"
                      onClick={onCloseMobile}
                      className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold text-white bg-[#0f2c56] hover:bg-[#163861] transition-colors"
                    >
                      <UserIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>Masuk</span>
                    </Link>
                    <Link
                      href="/register"
                      onClick={onCloseMobile}
                      className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold text-white bg-[#ce2731] hover:bg-[#b01e27] transition-colors"
                    >
                      <span>Daftar</span>
                    </Link>
                  </div>
                )}
              </div>

              {variant === "public" ? (
                user && (
                  <Link
                    href={baseDashboardPath}
                    onClick={onCloseMobile}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold text-white bg-[#ce2731] hover:bg-[#b01e27] transition-colors"
                  >
                    <LayoutDashboard className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Buka Dashboard</span>
                  </Link>
                )
              ) : (
                <Link
                  href="/"
                  onClick={onCloseMobile}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-[13px] font-bold text-white bg-[#ce2731] hover:bg-[#b01e27] transition-colors"
                >
                  <Home className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                  <span>Kembali ke Beranda</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </aside>

      {profilePopupOpen && user && (
        <UserProfilePopup
          user={user}
          baseDashboardPath={baseDashboardPath}
          onClose={() => setProfilePopupOpen(false)}
          onLogout={handleLogout}
          onUserUpdated={(updated) => setUser(updated)}
        />
      )}
    </>
  );
}

