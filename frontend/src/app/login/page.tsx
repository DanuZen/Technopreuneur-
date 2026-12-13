"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  X,
  AlertCircle,
  Mail,
  ExternalLink,
} from "lucide-react";
import { SplashScreen } from "@/components/ui/splash-screen";
import { api } from "@/lib/api";
import { ModalShell } from "@/components/ui/modal-shell";
import { getDashboardBasePath } from "@/lib/routes";

const DEMO_ACCOUNTS = [
  {
    id: "user",
    label: "Pencari Kerja (User)",
    email: "wira@student.unp.ac.id",
    name: "Wira Fikri Ramadanu",
    role: "jobseeker",
    path: "/user/dashboard",
  },
  {
    id: "company",
    label: "Perusahaan (Company)",
    email: "hr@nusantara.co.id",
    name: "PT Nusantara Inovasi",
    role: "employer",
    path: "/company/dashboard",
  },
  {
    id: "admin",
    label: "Administrator (Admin)",
    email: "admin@pasbana.ai",
    name: "Admin Pasbana",
    role: "admin",
    path: "/admin/dashboard",
  },
];

const FAQ_ITEMS = [
  {
    q: "Bagaimana cara mulai menggunakan Pasbana?",
    a: "Silakan daftar melalui halaman Daftar Sekarang sebagai Pencari Kerja atau Perusahaan, verifikasi alamat email Anda, lalu masuk menggunakan email dan kata sandi yang terdaftar.",
  },
  {
    q: "Bagaimana jika saya belum memiliki berkas CV?",
    a: "Pasbana menyediakan fitur Kuesioner Terpandu di halaman Onboarding sehingga Anda dapat menyusun resume standar ATS dari nol secara otomatis.",
  },
  {
    q: "Role apa saja yang tersedia di Pasbana?",
    a: "Pasbana menyediakan 3 role utama: Pencari Kerja (User) untuk evaluasi CV dan rekomendasi karir, Perusahaan (Company) untuk mitra rekrutmen, serta Administrator (Admin) untuk pengelolaan sistem.",
  },
];

const PORTAL_PREFIXES = ["/evaluate", "/dashboard", "/user", "/company", "/admin", "/jobs", "/apply"];

function getWebmailTarget(email: string): { label: string; url: string } {
  const domain = (email.split("@")[1] || "").toLowerCase();
  if (
    domain.includes("gmail") ||
    domain.includes("googlemail") ||
    domain.endsWith(".ac.id")
  ) {
    return { label: "Buka Gmail", url: "https://mail.google.com" };
  }
  if (
    domain.includes("outlook") ||
    domain.includes("hotmail") ||
    domain.includes("live.")
  ) {
    return { label: "Buka Outlook", url: "https://outlook.live.com" };
  }
  if (domain.includes("yahoo")) {
    return { label: "Buka Yahoo Mail", url: "https://mail.yahoo.com" };
  }
  return { label: "Buka Email Anda", url: "https://mail.google.com" };
}

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("wira@student.unp.ac.id");
  const [password, setPassword] = useState("pasbana2026");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verifyBanner, setVerifyBanner] = useState<string | null>(null);
  const [pendingVerifyEmail, setPendingVerifyEmail] = useState<string | null>(null);
  const [verifyEmailModal, setVerifyEmailModal] = useState<{
    open: boolean;
    email: string;
    emailSent?: boolean;
    resendMsg?: string | null;
    resending?: boolean;
  }>({ open: false, email: "", emailSent: false, resendMsg: null, resending: false });
  const [forgotModal, setForgotModal] = useState<{
    open: boolean;
    email: string;
    loading: boolean;
    sent: boolean;
    msg: string | null;
    error: string | null;
  }>({
    open: false,
    email: "",
    loading: false,
    sent: false,
    msg: null,
    error: null,
  });
  const [resetModal, setResetModal] = useState<{
    open: boolean;
    token: string;
    newPassword: string;
    confirmPassword: string;
    showPassword: boolean;
    loading: boolean;
    error: string | null;
  }>({
    open: false,
    token: "",
    newPassword: "",
    confirmPassword: "",
    showPassword: false,
    loading: false,
    error: null,
  });
  const [showFaqModal, setShowFaqModal] = useState(false);

  const [isEntered, setIsEntered] = useState(false);
  const [cameFromRegister] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      return sessionStorage.getItem("pasbana_prev_path") === "/register";
    } catch {
      return false;
    }
  });
  const [exitDirection, setExitDirection] = useState<"left" | "right" | null>(null);

  useEffect(() => {
    router.prefetch("/");
    router.prefetch("/register");
    router.prefetch("/user/dashboard");
    router.prefetch("/company/dashboard");
    router.prefetch("/admin/dashboard");
    try {
      sessionStorage.setItem("pasbana_prev_path", "/login");
    } catch {
      // ignore
    }

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const registered = params.get("registered");
      const registeredEmail = params.get("email") || "";
      const verifyFlag = params.get("verify");
      const verifyToken = params.get("token");
      const resetFlag = params.get("reset");

      if (registered === "1") {
        const wasSent = params.get("sent") === "1";
        if (registeredEmail) {
          setIdentifier(registeredEmail);
          if (wasSent) {
            setPendingVerifyEmail(registeredEmail);
          }
        }
        setPassword("");
        setVerifyEmailModal({
          open: true,
          email: registeredEmail,
          emailSent: wasSent,
          resendMsg: null,
          resending: false,
        });
      } else if (verifyFlag === "1" && verifyToken) {
        api
          .verifyEmailToken(verifyToken)
          .then((res) => {
            if (res.email) setIdentifier(res.email);
            setPassword("");
            setPendingVerifyEmail(null);
            setVerifyBanner(
              res.message ||
                "Email Anda berhasil diverifikasi. Silakan masuk menggunakan akun Anda."
            );
          })
          .catch((err) => {
            setError(
              err instanceof Error
                ? err.message
                : "Tautan verifikasi email tidak valid atau sudah kedaluwarsa."
            );
          });
      } else if (resetFlag === "1" && verifyToken) {
        setResetModal({
          open: true,
          token: verifyToken,
          newPassword: "",
          confirmPassword: "",
          showPassword: false,
          loading: false,
          error: null,
        });
      }
    }

    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setIsEntered(true);
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
    };
  }, [router]);

  const [splash, setSplash] = useState<{
    active: boolean;
    msg: string;
    sub: string;
    targetPath?: string;
  }>({
    active: false,
    msg: "Memuat Pasbana...",
    sub: "Platform Evaluasi CV Objektif & Pencocokan Karir",
  });

  const handleResendVerification = async () => {
    const targetEmail = (verifyEmailModal.email || identifier).trim();
    if (!targetEmail || verifyEmailModal.resending) return;
    setVerifyEmailModal((prev) => ({
      ...prev,
      resending: true,
      resendMsg: null,
    }));
    try {
      const res = await api.resendVerification(targetEmail);
      setVerifyEmailModal((prev) => ({
        ...prev,
        resending: false,
        resendMsg: res.message,
      }));
    } catch (err) {
      setVerifyEmailModal((prev) => ({
        ...prev,
        resending: false,
        resendMsg:
          err instanceof Error
            ? err.message
            : "Gagal mengirim ulang email verifikasi.",
      }));
    }
  };

  const handleBackToHome = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    if (exitDirection) return;
    setExitDirection("right");
    setTimeout(() => {
      router.push("/");
    }, 340);
  };

  const getPostLoginTarget = (defaultPath: string, roleName: string): string => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const next = params.get("next");
      if (
        next &&
        next.startsWith("/") &&
        (roleName === "jobseeker" || roleName === "user")
      ) {
        return next;
      }
    }
    return defaultPath;
  };

  const triggerPortalTransition = (
    targetPath: string,
    roleLabel: string,
    userObj?: {
      id: string;
      name: string;
      email: string;
      role: string;
      hasCompletedCvCheck?: boolean;
    },
    isDemoFallback = false
  ) => {
    if (exitDirection) return;
    if (userObj) {
      try {
        const prevRaw = localStorage.getItem("cm_user");
        const prevUser = prevRaw ? (JSON.parse(prevRaw) as { id?: string }) : null;
        if (prevUser?.id && prevUser.id !== userObj.id) {
          localStorage.removeItem("cm_analysis");
          localStorage.removeItem("cm_history");
          localStorage.removeItem("pasbana_user_profile_detail");
          localStorage.removeItem("pasbana_saved_jobs");
        }
        localStorage.setItem("cm_user", JSON.stringify(userObj));
        if (isDemoFallback) {
          localStorage.setItem("cm_token", "demo-session-token-pasbana");
        }
      } catch {
        // ignore
      }
    }
    setSplash({
      active: true,
      msg: `Mengarahkan ke ${roleLabel}...`,
      sub: "Menyiapkan ruang evaluasi & antarmuka akun Anda",
      targetPath,
    });
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetEmail = forgotModal.email.trim();
    if (!targetEmail || forgotModal.loading) return;
    setForgotModal((prev) => ({
      ...prev,
      loading: true,
      error: null,
      msg: null,
    }));
    try {
      const res = await api.forgotPassword(targetEmail);
      setForgotModal((prev) => ({
        ...prev,
        loading: false,
        sent: res.sent,
        msg: res.message,
      }));
    } catch (err) {
      setForgotModal((prev) => ({
        ...prev,
        loading: false,
        sent: false,
        error:
          err instanceof Error
            ? err.message
            : "Gagal memproses permintaan reset kata sandi.",
      }));
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (resetModal.loading) return;
    if (resetModal.newPassword.length < 6) {
      setResetModal((prev) => ({
        ...prev,
        error: "Kata sandi baru minimal 6 karakter.",
      }));
      return;
    }
    if (resetModal.newPassword !== resetModal.confirmPassword) {
      setResetModal((prev) => ({
        ...prev,
        error: "Konfirmasi kata sandi baru tidak cocok.",
      }));
      return;
    }
    setResetModal((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await api.resetPassword(resetModal.token, resetModal.newPassword);
      if (res.email) setIdentifier(res.email);
      setPassword("");
      setResetModal((prev) => ({ ...prev, open: false, loading: false }));
      setVerifyBanner(
        res.message ||
          "Kata sandi Anda berhasil diperbarui. Silakan masuk menggunakan kata sandi baru."
      );
      if (typeof window !== "undefined") {
        router.replace("/login");
      }
    } catch (err) {
      setResetModal((prev) => ({
        ...prev,
        loading: false,
        error:
          err instanceof Error
            ? err.message
            : "Tautan reset kata sandi tidak valid atau sudah kedaluwarsa.",
      }));
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (exitDirection || loading) return;
    setError(null);

    const exactIdentifier = identifier.trim();
    if (!exactIdentifier || !password) {
      setError("Email dan kata sandi wajib diisi.");
      return;
    }

    setLoading(true);

    try {
      const res = await api.login({ email: exactIdentifier, password });
      const dest = getPostLoginTarget(
        getDashboardBasePath(res.user.role),
        res.user.role
      );
      triggerPortalTransition(dest, "Dashboard Akun", {
        id: res.user.id,
        name: res.user.name,
        email: res.user.email,
        role: res.user.role,
        hasCompletedCvCheck: res.user.hasCompletedCvCheck,
      });
    } catch (err) {
      const typedErr = err as Error & {
        status?: number;
        requiresEmailVerification?: boolean;
        email?: string;
      };
      if (typedErr.requiresEmailVerification) {
        const targetEmail = typedErr.email || identifier.trim();
        setPendingVerifyEmail(targetEmail);
        setVerifyEmailModal({
          open: true,
          email: targetEmail,
          emailSent: true,
          resendMsg: null,
          resending: false,
        });
        setError(typedErr.message);
        setLoading(false);
        return;
      }
      const status = typedErr.status;
      if (status && status >= 400) {
        setError(
          err instanceof Error
            ? err.message
            : "Email atau kata sandi tidak sesuai."
        );
        setLoading(false);
        return;
      }

      // Hanya izinkan fallback offline jika persis kredensial akun demo yang valid (case-sensitive)
      const exactDemoMatch = DEMO_ACCOUNTS.find(
        (r) => exactIdentifier === r.email && password === "pasbana2026"
      );

      if (exactDemoMatch) {
        const dest = getPostLoginTarget(exactDemoMatch.path, exactDemoMatch.role);
        triggerPortalTransition(
          dest,
          exactDemoMatch.label,
          {
            id: `demo-${exactDemoMatch.id}`,
            name: exactDemoMatch.name,
            email: exactDemoMatch.email,
            role: exactDemoMatch.role,
            hasCompletedCvCheck: true,
          },
          true
        );
      } else {
        setError(
          "Layanan autentikasi tidak terjangkau atau kredensial salah. Pastikan server aktif dan periksa email/kata sandi Anda."
        );
        setLoading(false);
      }
    }
  };

  const pageSlideClass = exitDirection
    ? exitDirection === "left"
      ? "login-slide-out-left"
      : "login-slide-out-right"
    : "";

  const morphCardStyle: React.CSSProperties = !isEntered
    ? cameFromRegister
      ? {
          top: "0px",
          left: "0px",
          width: "calc(50% - 16px)",
          height: "100%",
        }
      : {
          top: "0px",
          left: "0px",
          width: "100%",
          height: "100%",
        }
    : {
        top: "0px",
        left: "calc(50% + 16px)",
        width: "calc(50% - 16px)",
        height: "100%",
      };

  return (
    <div className="relative w-full overflow-hidden bg-white">
      {/* Splash Screen Overlay during portal transition */}
      {splash.active && (
        <SplashScreen
          isVisible={splash.active}
          variant="fade"
          message={splash.msg}
          subMessage={splash.sub}
          duration={1000}
          onFinish={() => {
            if (splash.targetPath) {
              router.push(splash.targetPath);
            }
          }}
        />
      )}

      <div
        className={`relative h-dvh lg:min-h-screen lg:h-auto w-full flex flex-col lg:flex-row bg-white overflow-hidden lg:overflow-x-hidden ${pageSlideClass}`}
      >
        {/* PERSISTENT MORPHING SHOWCASE CARD (Desktop lg+) */}
        <div
          className="hidden lg:block absolute inset-4 pointer-events-none z-10"
          aria-hidden="true"
        >
          <div className="relative w-full h-full">
            <div
              className="absolute rounded-[32px] xl:rounded-[40px] bg-gradient-to-br from-[#0a1f3d] via-[#0f2c56] to-[#163c73] overflow-hidden transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={morphCardStyle}
            >
              <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-white/5 blur-3xl pointer-events-none" />
              <div className="absolute -bottom-28 -right-28 w-96 h-96 rounded-full bg-[#ce2731]/25 blur-3xl pointer-events-none animate-pulse-glow" />
              <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.07)_0%,transparent_62%)]" />
            </div>
          </div>
        </div>

        {/* LEFT COLUMN (50% Width): Full-Screen Clean Form Panel */}
        <div
          className={`w-full lg:w-1/2 h-full lg:min-h-screen lg:h-auto p-6 sm:p-8 lg:p-12 xl:p-16 flex flex-col justify-between bg-white lg:bg-transparent z-20 overflow-y-auto scrollbar-none transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isEntered ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          }`}
        >
          {/* Top Utility Header */}
          <div className="flex items-center justify-end animate-fade-in-up delay-100">
            <button
              type="button"
              onClick={() => setShowFaqModal(true)}
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#0f2c56] transition-colors cursor-pointer group"
            >
              <HelpCircle className="w-4 h-4 text-[#ce2731] group-hover:scale-105 transition-transform" />
              <span className="hidden sm:inline">Pusat Bantuan</span>
            </button>
          </div>

          {/* Form Content Body */}
          <div className="max-w-md w-full mx-auto my-auto space-y-5 py-4">
            {/* Title & Subtitle */}
            <div className="space-y-1.5 text-center animate-fade-in-up delay-200">
              <span className="inline-block px-3 py-1 rounded-full bg-[#0f2c56]/10 text-[#0f2c56] text-[10.5px] font-extrabold tracking-widest uppercase">
                PORTAL KARIR • PASBANA
              </span>
              <h1 className="text-3xl sm:text-4xl font-black text-[#0f2c56] tracking-tight">
                Selamat Datang
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 font-medium">
                Masukkan email akun dan kata sandi Anda untuk melanjutkan
              </p>
            </div>

            {verifyBanner && (
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span className="font-semibold">{verifyBanner}</span>
              </div>
            )}

            {pendingVerifyEmail && !verifyBanner && (() => {
              const webmail = getWebmailTarget(pendingVerifyEmail);
              return (
                <div className="p-3.5 bg-amber-50 border border-amber-200 text-amber-950 text-xs rounded-xl space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2">
                      <Mail className="w-4 h-4 shrink-0 text-[#ce2731] mt-0.5" />
                      <div className="space-y-0.5">
                        <p className="font-extrabold text-[#0f2c56]">
                          Status Verifikasi Email: Belum Diverifikasi
                        </p>
                        <p className="text-[11px] text-slate-700 leading-relaxed">
                          Cek kotak masuk <span className="font-bold text-[#0f2c56]">{pendingVerifyEmail}</span> (atau folder Spam/Promosi) dan klik tombol verifikasi agar akun aktif sebelum login.
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <a
                      href={webmail.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#ce2731] hover:bg-[#0f2c56] text-white text-[11px] font-bold transition-colors"
                    >
                      <span>{webmail.label}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <button
                      type="button"
                      onClick={handleResendVerification}
                      disabled={verifyEmailModal.resending}
                      className="inline-flex items-center px-3 py-1.5 rounded-lg bg-white border border-amber-300 hover:border-[#0f2c56] text-[#0f2c56] text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {verifyEmailModal.resending ? "Mengirim..." : "Kirim Ulang Email"}
                    </button>
                  </div>
                  {verifyEmailModal.resendMsg && (
                    <p className="text-[11px] font-semibold text-emerald-700">
                      {verifyEmailModal.resendMsg}
                    </p>
                  )}
                </div>
              );
            })()}

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs flex items-center gap-2 shadow-2xs">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Form Inputs with Floating Notched Outline Labels */}
            <form onSubmit={handleLogin} className="space-y-4 pt-2 animate-fade-in-up delay-300">
              {/* Email / Username Input Box */}
              <div className="group relative flex items-center bg-white border border-slate-300 hover:border-[#0f2c56]/50 focus-within:border-[#0f2c56] focus-within:ring-4 focus-within:ring-[#0f2c56]/10 focus-within:shadow-[0_8px_24px_-4px_rgba(15,44,86,0.18)] rounded-xl px-3.5 py-3 transition-all duration-300 shadow-2xs">
                <label
                  htmlFor="login-identifier"
                  className="absolute -top-2.5 left-3.5 bg-white px-1.5 text-[10px] font-bold text-slate-500 uppercase tracking-wider group-focus-within:text-[#0f2c56] group-focus-within:font-extrabold transition-all duration-200 z-10 leading-none select-none pointer-events-none"
                >
                  Email / Username
                </label>

                <div className="w-8 h-8 rounded-lg bg-[#0f2c56]/10 border border-[#0f2c56]/20 text-[#0f2c56] flex items-center justify-center shrink-0 mr-3 transition-all duration-300 group-focus-within:bg-[#0f2c56] group-focus-within:text-white">
                  <User className="w-4 h-4" />
                </div>

                <input
                  id="login-identifier"
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                  placeholder="Masukkan email akun..."
                  className="w-full text-xs sm:text-sm font-semibold text-slate-900 placeholder:text-slate-300 bg-transparent focus:outline-none"
                />

                {identifier.trim() && (
                  <div className="w-5 h-5 rounded-full bg-[#0f2c56]/10 text-[#0f2c56] flex items-center justify-center shrink-0 ml-2">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                )}

                {/* Laser Accent Line */}
                <div className="absolute -bottom-[1px] left-2 right-2 h-[2px] rounded-full bg-gradient-to-r from-[#0f2c56] via-[#ce2731] to-[#0f2c56] scale-x-0 group-focus-within:scale-x-100 transition-transform duration-500 ease-out origin-center pointer-events-none" />
              </div>

              {/* Password Input Box */}
              <div className="group relative flex items-center bg-white border border-slate-300 hover:border-[#0f2c56]/50 focus-within:border-[#0f2c56] focus-within:ring-4 focus-within:ring-[#0f2c56]/10 focus-within:shadow-[0_8px_24px_-4px_rgba(15,44,86,0.18)] rounded-xl px-3.5 py-3 transition-all duration-300 shadow-2xs">
                <label
                  htmlFor="login-password"
                  className="absolute -top-2.5 left-3.5 bg-white px-1.5 text-[10px] font-bold text-slate-500 uppercase tracking-wider group-focus-within:text-[#0f2c56] group-focus-within:font-extrabold transition-all duration-200 z-10 leading-none select-none pointer-events-none"
                >
                  Kata Sandi
                </label>

                <div className="w-8 h-8 rounded-lg bg-[#0f2c56]/10 border border-[#0f2c56]/20 text-[#0f2c56] flex items-center justify-center shrink-0 mr-3 transition-all duration-300 group-focus-within:bg-[#0f2c56] group-focus-within:text-white">
                  <Lock className="w-4 h-4" />
                </div>

                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="Masukkan kata sandi..."
                  className="w-full text-xs sm:text-sm font-semibold text-slate-900 placeholder:text-slate-300 bg-transparent focus:outline-none tracking-wider"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Tampilkan atau sembunyikan kata sandi"
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-[#0f2c56] transition-colors ml-1 cursor-pointer shrink-0"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>

                {/* Laser Accent Line */}
                <div className="absolute -bottom-[1px] left-2 right-2 h-[2px] rounded-full bg-gradient-to-r from-[#0f2c56] via-[#ce2731] to-[#0f2c56] scale-x-0 group-focus-within:scale-x-100 transition-transform duration-500 ease-out origin-center pointer-events-none" />
              </div>

              <div className="flex items-center justify-end -mt-1">
                <button
                  type="button"
                  onClick={() =>
                    setForgotModal({
                      open: true,
                      email: identifier.trim(),
                      loading: false,
                      sent: false,
                      msg: null,
                      error: null,
                    })
                  }
                  className="text-xs font-bold text-[#0f2c56] hover:text-[#ce2731] transition-colors cursor-pointer"
                >
                  Lupa kata sandi?
                </button>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-6 rounded-xl bg-[#0f2c56] hover:bg-[#173d74] active:scale-[0.99] text-white font-extrabold text-xs sm:text-sm transition-all duration-200 shadow-md shadow-[#0f2c56]/25 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Mengotentikasi...</span>
                  </>
                ) : (
                  <>
                    <span>Masuk</span>
                    <ArrowRight className="w-4 h-4 text-white" />
                  </>
                )}
              </button>
            </form>

            <p className="text-center text-xs text-slate-500 pt-1 animate-fade-in-up delay-300">
              Belum punya akun?{" "}
              <Link href="/register" className="text-[#ce2731] font-bold hover:underline">
                Daftar Sekarang
              </Link>
            </p>
          </div>

          {/* Footer Note */}
          <div className="text-center space-y-1.5">
            <p className="text-xs text-slate-400 font-medium leading-relaxed">
              Pasbana - Platform Evaluasi CV &amp; Pencocokan Karir <br />
              © 2026 Pasbana. All rights reserved.
            </p>
          </div>
        </div>

        {/* RIGHT COLUMN (50% Width): Rounded Box Showcase (Matching Splash Screen) */}
        <div
          className={`hidden lg:flex w-1/2 min-h-screen p-4 z-20 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] delay-150 ${
            isEntered ? "opacity-100 scale-100" : "opacity-0 scale-95"
          }`}
        >
          <div className="relative w-full h-full rounded-[32px] xl:rounded-[40px] flex flex-col items-center justify-center p-10 xl:p-14 text-white overflow-hidden">
            {/* Centered Large Brand Text Logo */}
            <div className="relative z-10 flex flex-col items-center text-center space-y-7 max-w-lg mx-auto">
              <div className="animate-fade-in-up delay-200">
                <Image
                  src="/logo-text-white.webp"
                  alt="Pasbana - Kerja Pas, Karir Naik Class"
                  width={360}
                  height={118}
                  className="w-64 xl:w-80 h-auto object-contain drop-shadow-[0_20px_38px_rgba(0,0,0,0.35)]"
                  priority
                />
              </div>

              <p className="text-sm xl:text-base text-slate-200/90 font-medium leading-relaxed max-w-md animate-fade-in-up delay-300">
                Evaluasi kesiapan CV secara objektif dalam 5 dimensi dan temukan peluang karir terbaik sesuai kompetensi Anda.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-2.5 animate-fade-in-up delay-300">
                <span className="px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-bold text-white/95 backdrop-blur-xs">
                  Evaluasi CV 5 Dimensi
                </span>
                <span className="px-3.5 py-1.5 rounded-full bg-[#ce2731] text-xs font-bold text-white shadow-sm">
                  Standar ATS HRD
                </span>
                <span className="px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-bold text-white/95 backdrop-blur-xs">
                  Pencocokan Loker AI
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Email Verification Reminder Popup After Registration */}
      {verifyEmailModal.open && (() => {
        const webmail = getWebmailTarget(verifyEmailModal.email);
        return (
          <ModalShell
            onClose={() =>
              setVerifyEmailModal((prev) => ({ ...prev, open: false }))
            }
            ariaLabel="Cek Email untuk Verifikasi Akun"
            badge="Pendaftaran Berhasil"
            headerPills={
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/15 text-white/95 text-[10px] font-bold uppercase tracking-wider">
                Verifikasi Email
              </span>
            }
            title="Cek Kotak Masuk Email Anda"
            subtitle="Akun Anda berhasil didaftarkan ke database. Verifikasi email terlebih dahulu sebelum masuk ke portal Pasbana."
            size="md"
            footer={
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleResendVerification}
                  disabled={verifyEmailModal.resending}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-white border border-slate-200 text-[#0f2c56] hover:border-[#0f2c56] text-xs font-bold cursor-pointer transition-colors disabled:opacity-60"
                >
                  {verifyEmailModal.resending
                    ? "Mengirim..."
                    : "Kirim Ulang Email"}
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setVerifyEmailModal((prev) => ({ ...prev, open: false }))
                    }
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-[#edf2f9] hover:bg-slate-200 text-[#0f2c56] text-xs font-bold cursor-pointer transition-colors"
                  >
                    {verifyEmailModal.emailSent ? "Saya Sudah Verifikasi" : "Lanjut Masuk"}
                  </button>
                  <a
                    href={webmail.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-xl bg-[#ce2731] hover:bg-[#0f2c56] text-white text-xs font-extrabold transition-colors"
                  >
                    <span>{webmail.label}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            }
          >
            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-[#f4f7fb] border border-slate-200 flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#0f2c56] text-white flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      Email Terdaftar
                    </p>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                        verifyEmailModal.emailSent
                          ? "bg-amber-100 text-amber-800 border border-amber-200"
                          : "bg-emerald-100 text-emerald-800 border border-emerald-200"
                      }`}
                    >
                      {verifyEmailModal.emailSent
                        ? "Status: Belum Diverifikasi"
                        : "Siap Masuk"}
                    </span>
                  </div>
                  <p className="text-sm font-extrabold text-[#0f2c56] truncate">
                    {verifyEmailModal.email || identifier}
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {verifyEmailModal.emailSent
                      ? "Wajib cek kotak masuk email Anda (atau folder Spam / Promosi) terlebih dahulu untuk memastikan email sudah diverifikasi. Klik tombol Verifikasi Email Sekarang di dalam email tersebut sebelum masuk ke portal Pasbana."
                      : "Akun Anda telah tersimpan permanen di database. Buka kotak masuk email Anda untuk konfirmasi atau langsung klik Lanjut Masuk menggunakan email dan kata sandi yang baru didaftarkan."}
                  </p>
                </div>
              </div>

              {verifyEmailModal.resendMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
                  {verifyEmailModal.resendMsg}
                </div>
              )}
            </div>
          </ModalShell>
        );
      })()}

      {/* Forgot Password Modal */}
      {forgotModal.open && (() => {
        const webmail = getWebmailTarget(forgotModal.email);
        return (
          <ModalShell
            onClose={() =>
              setForgotModal((prev) => ({ ...prev, open: false }))
            }
            ariaLabel="Atur Ulang Kata Sandi"
            badge="Keamanan Akun"
            headerPills={
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/15 text-white/95 text-[10px] font-bold uppercase tracking-wider">
                Reset Kata Sandi
              </span>
            }
            title="Lupa Kata Sandi Anda?"
            subtitle="Masukkan alamat email akun terdaftar (perhatikan huruf besar/kecil). Kami akan mengirimkan tautan untuk mengatur ulang kata sandi."
            size="md"
            onSubmit={handleForgotSubmit}
            footer={
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setForgotModal((prev) => ({ ...prev, open: false }))
                  }
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-white border border-slate-200 text-[#0f2c56] hover:border-[#0f2c56] text-xs font-bold cursor-pointer transition-colors"
                >
                  Tutup
                </button>
                <div className="flex items-center gap-2">
                  {forgotModal.sent && (
                    <a
                      href={webmail.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#edf2f9] hover:bg-slate-200 text-[#0f2c56] text-xs font-bold transition-colors"
                    >
                      <span>{webmail.label}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <button
                    type="submit"
                    disabled={forgotModal.loading}
                    className="min-h-[42px] px-5 py-2 rounded-xl bg-[#ce2731] hover:bg-[#0f2c56] text-white text-xs font-extrabold cursor-pointer transition-colors disabled:opacity-60"
                  >
                    {forgotModal.loading
                      ? "Mengirim..."
                      : forgotModal.sent
                      ? "Kirim Ulang Tautan"
                      : "Kirim Tautan Reset"}
                  </button>
                </div>
              </div>
            }
          >
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#0f2c56] mb-1.5">
                  Email Akun Terdaftar
                </label>
                <input
                  type="email"
                  required
                  value={forgotModal.email}
                  onChange={(e) =>
                    setForgotModal((prev) => ({ ...prev, email: e.target.value }))
                  }
                  placeholder="nama@email.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-[#0f2c56] focus:outline-none focus:border-[#0f2c56]"
                />
              </div>

              {forgotModal.error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                  {forgotModal.error}
                </div>
              )}

              {forgotModal.msg && (
                <div
                  className={`p-3 rounded-xl border text-xs font-semibold ${
                    forgotModal.sent
                      ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                      : "bg-amber-50 border-amber-200 text-amber-800"
                  }`}
                >
                  {forgotModal.msg}
                </div>
              )}
            </div>
          </ModalShell>
        );
      })()}

      {/* Reset Password Modal (Opened from ?reset=1&token=...) */}
      {resetModal.open && (
        <ModalShell
          onClose={() => setResetModal((prev) => ({ ...prev, open: false }))}
          ariaLabel="Buat Kata Sandi Baru"
          badge="Reset Kata Sandi"
          headerPills={
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/15 text-white/95 text-[10px] font-bold uppercase tracking-wider">
              Tautan Terverifikasi
            </span>
          }
          title="Buat Kata Sandi Baru"
          subtitle="Masukkan kata sandi baru minimal 6 karakter untuk mengamankan akun Pasbana Anda."
          size="sm"
          onSubmit={handleResetSubmit}
          footer={
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  setResetModal((prev) => ({ ...prev, open: false }))
                }
                className="min-h-[42px] px-4 py-2 rounded-xl bg-white border border-slate-200 text-[#0f2c56] text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={resetModal.loading}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#ce2731] hover:bg-[#0f2c56] text-white text-xs font-extrabold cursor-pointer transition-colors disabled:opacity-60"
              >
                {resetModal.loading ? "Menyimpan..." : "Simpan Kata Sandi"}
              </button>
            </div>
          }
        >
          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#0f2c56] mb-1">
                Kata Sandi Baru
              </label>
              <div className="relative flex items-center">
                <input
                  type={resetModal.showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  value={resetModal.newPassword}
                  onChange={(e) =>
                    setResetModal((prev) => ({
                      ...prev,
                      newPassword: e.target.value,
                    }))
                  }
                  placeholder="Minimal 6 karakter"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-[#0f2c56] focus:outline-none focus:border-[#0f2c56]"
                />
                <button
                  type="button"
                  onClick={() =>
                    setResetModal((prev) => ({
                      ...prev,
                      showPassword: !prev.showPassword,
                    }))
                  }
                  className="absolute right-2.5 text-slate-400 hover:text-[#0f2c56] cursor-pointer"
                  aria-label="Tampilkan atau sembunyikan kata sandi baru"
                >
                  {resetModal.showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#0f2c56] mb-1">
                Konfirmasi Kata Sandi Baru
              </label>
              <input
                type={resetModal.showPassword ? "text" : "password"}
                required
                minLength={6}
                value={resetModal.confirmPassword}
                onChange={(e) =>
                  setResetModal((prev) => ({
                    ...prev,
                    confirmPassword: e.target.value,
                  }))
                }
                placeholder="Ulangi kata sandi baru"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-[#0f2c56] focus:outline-none focus:border-[#0f2c56]"
              />
            </div>

            {resetModal.error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                {resetModal.error}
              </div>
            )}
          </div>
        </ModalShell>
      )}

      {/* FAQ Modal (Pusat Bantuan) */}
      {showFaqModal && (
        <ModalShell
          onClose={() => setShowFaqModal(false)}
          ariaLabel="Pusat Bantuan"
          badge="Pusat Bantuan"
          headerPills={
            <>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/15 text-white/95 text-[10px] font-bold uppercase tracking-wider">
                Panduan Akses
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/15 text-white/95 text-[10px] font-bold uppercase tracking-wider">
                UU PDP
              </span>
            </>
          }
          title="Panduan Akses & Fitur Pasbana"
          subtitle="Informasi singkat mengenai peran akun, evaluasi CV ATS, dan perlindungan data."
          size="md"
          footer={
            <button
              type="button"
              onClick={() => setShowFaqModal(false)}
              className="w-full min-h-[42px] px-5 py-2 rounded-xl bg-[#0f2c56] hover:bg-[#ce2731] text-white font-bold text-xs transition-colors cursor-pointer"
            >
              Tutup Panduan
            </button>
          }
        >
          {FAQ_ITEMS.map((item, idx) => (
            <div
              key={idx}
              className="p-3.5 rounded-2xl bg-[#edf2f9] border border-slate-200/80 space-y-1.5"
            >
              <h4 className="text-xs font-extrabold text-[#0f2c56] flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#ce2731] shrink-0" />
                <span>{item.q}</span>
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed pl-6">{item.a}</p>
            </div>
          ))}
        </ModalShell>
      )}
    </div>
  );
}
