import { Router, Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { getDb, saveDbAsync, UserRole } from "../store/dataStore";
import { authenticateJWT, AuthenticatedRequest } from "../middlewares/auth";
import { authLimiter } from "../middlewares/rateLimiter";
import { getJwtSecret } from "../utils/jwt";
import {
  sendPasswordResetEmail,
  sendVerificationEmail,
} from "../services/emailService";

const router = Router();

function signToken(payload: { userId: string; email: string; role: UserRole }): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: "7d" });
}

function signEmailVerificationToken(userId: string, email: string): string {
  return jwt.sign({ userId, email, purpose: "verify_email" }, getJwtSecret(), {
    expiresIn: "24h",
  });
}

function signPasswordResetToken(
  userId: string,
  email: string,
  pwdFp: string
): string {
  return jwt.sign(
    { userId, email, pwdFp, purpose: "reset_password" },
    getJwtSecret(),
    { expiresIn: "1h" }
  );
}

function resolveFrontendBaseUrl(req: Request): string {
  const configured = (process.env.FRONTEND_URL || "").trim();
  if (configured) return configured.replace(/\/+$/, "");
  const origin = String(req.headers.origin || "").trim();
  if (origin.startsWith("http://") || origin.startsWith("https://")) {
    return origin.replace(/\/+$/, "");
  }
  return "https://pasbana.dann.studio";
}

async function dispatchVerificationEmail(params: {
  req: Request;
  userId: string;
  email: string;
  name: string;
  role: string;
}) {
  const baseUrl = resolveFrontendBaseUrl(params.req);
  const verifyToken = signEmailVerificationToken(params.userId, params.email);
  const verifyLink = `${baseUrl}/login?verify=1&token=${encodeURIComponent(verifyToken)}`;
  return sendVerificationEmail({
    email: params.email,
    name: params.name,
    role: params.role,
    verifyLink,
  });
}

// POST /api/auth/register
router.post("/register", authLimiter, async (req: Request, res: Response) => {
  try {
    const { name, email, password, role, pdpConsent, legality } = req.body || {};

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Nama, email, dan kata sandi wajib diisi.",
      });
    }

    if (String(password).length < 6) {
      return res.status(400).json({
        message: "Kata sandi minimal 6 karakter.",
      });
    }

    const trimmedEmail = String(email).trim();
    const db = getDb();

    if (
      db.users.some(
        (u) => u.email.toLowerCase() === trimmedEmail.toLowerCase()
      )
    ) {
      return res.status(409).json({
        message: "Email sudah terdaftar. Silakan masuk menggunakan akun Anda.",
      });
    }

    const mappedRole: UserRole =
      role === "company" || role === "employer"
        ? "employer"
        : role === "admin"
        ? "admin"
        : "jobseeker";

    const userId = `usr-${Date.now()}`;
    const passwordHash = await bcrypt.hash(String(password), 10);
    const now = new Date().toISOString();

    const newUser = {
      id: userId,
      name: String(name).trim(),
      email: trimmedEmail,
      passwordHash,
      role: mappedRole,
      pdpConsent: Boolean(pdpConsent ?? true),
      hasCompletedCvCheck: mappedRole !== "jobseeker",
      emailVerified: true,
      createdAt: now,
    };

    db.users.push(newUser);
    let createdCompanyId: string | null = null;

    if (mappedRole === "jobseeker") {
      db.profiles.push({
        userId,
        fullName: newUser.name,
        headline: "Pencari Kerja Baru",
        contactEmail: trimmedEmail,
        city: "Indonesia",
        seniorityLevel: "Junior / Fresh Graduate",
        summary: "",
        skills: { technical: [], soft: [], tools: [] },
        experiences: [],
        education: [],
      });
    } else if (mappedRole === "employer") {
      createdCompanyId = `comp-${Date.now()}`;
      db.companies.push({
        id: createdCompanyId,
        ownerUserId: userId,
        companyName: newUser.name,
        industry: legality?.sector || "Teknologi & Industri",
        website: legality?.website || "",
        city: legality?.location || "Indonesia",
        keywords: legality?.keywords || "",
        description: "Mitra perusahaan terdaftar di ekosistem Pasbana.",
        nib: legality?.nib || "",
        npwp: legality?.npwp || "",
        legalityDoc:
          legality?.nib && legality?.npwp
            ? "Menunggu Audit NIB & NPWP"
            : "Menunggu Kelengkapan Legalitas",
        pdpCompliance: "Persetujuan UU PDP Tercatat",
        status: "pending",
        note: "Pendaftaran perusahaan baru menunggu audit dan verifikasi oleh Admin.",
        createdAt: now,
      });
    }

    try {
      await saveDbAsync(db);
    } catch (syncErr) {
      db.users = db.users.filter((u) => u.id !== userId);
      db.profiles = db.profiles.filter((p) => p.userId !== userId);
      if (createdCompanyId) {
        db.companies = db.companies.filter((c) => c.id !== createdCompanyId);
      }
      throw syncErr;
    }

    const emailResult = await dispatchVerificationEmail({
      req,
      userId: newUser.id,
      email: newUser.email,
      name: newUser.name,
      role: newUser.role,
    });

    if (emailResult.sent) {
      newUser.emailVerified = false;
      await saveDbAsync(db);
    }

    const token = signToken({
      userId: newUser.id,
      email: newUser.email,
      role: newUser.role,
    });

    return res.status(201).json({
      token,
      requiresEmailVerification: true,
      verificationEmailSent: emailResult.sent,
      emailProvider: emailResult.provider,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        hasCompletedCvCheck: newUser.hasCompletedCvCheck,
        emailVerified: newUser.emailVerified,
        createdAt: newUser.createdAt,
      },
    });
  } catch (err) {
    return res.status(500).json({
      message: err instanceof Error ? err.message : "Gagal mendaftarkan akun.",
    });
  }
});

// POST /api/auth/login
router.post("/login", authLimiter, async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({
        message: "Email dan kata sandi wajib diisi.",
      });
    }

    const trimmedEmail = String(email).trim();
    const db = getDb();
    // Pencocokan email bersifat strict (case-sensitive sesuai penulisan saat daftar)
    const user = db.users.find((u) => u.email === trimmedEmail);

    if (!user) {
      return res.status(401).json({
        message: "Email atau kata sandi tidak sesuai.",
      });
    }

    const valid = await bcrypt.compare(String(password), user.passwordHash);
    if (!valid) {
      return res.status(401).json({
        message: "Email atau kata sandi tidak sesuai.",
      });
    }

    if (user.emailVerified === false) {
      return res.status(403).json({
        message:
          "Email Anda belum diverifikasi. Silakan buka kotak masuk email Anda dan klik tautan verifikasi terlebih dahulu.",
        requiresEmailVerification: true,
        email: user.email,
      });
    }

    const token = signToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    return res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        hasCompletedCvCheck: user.hasCompletedCvCheck,
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    return res.status(500).json({
      message: err instanceof Error ? err.message : "Gagal memproses login.",
    });
  }
});

// GET /api/auth/verify-email
router.get("/verify-email", async (req: Request, res: Response) => {
  const token = String(req.query.token || "").trim();
  if (!token) {
    return res.status(400).json({ message: "Token verifikasi tidak ditemukan." });
  }
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as {
      userId?: string;
      email?: string;
      purpose?: string;
    };
    if (decoded.purpose !== "verify_email" || !decoded.userId) {
      return res.status(400).json({ message: "Token verifikasi tidak valid." });
    }
    const db = getDb();
    const user = db.users.find((u) => u.id === decoded.userId);
    if (!user) {
      return res.status(404).json({ message: "Akun pengguna tidak ditemukan." });
    }
    if (user.emailVerified === false) {
      user.emailVerified = true;
      await saveDbAsync(db);
    }
    return res.json({
      verified: true,
      email: user.email,
      message: "Email Anda berhasil diverifikasi. Silakan masuk menggunakan akun Anda.",
    });
  } catch {
    return res.status(400).json({
      message: "Tautan verifikasi tidak valid atau sudah kedaluwarsa.",
    });
  }
});

// POST /api/auth/resend-verification
router.post("/resend-verification", authLimiter, async (req: Request, res: Response) => {
  const trimmedEmail = String(req.body?.email || "").trim();
  if (!trimmedEmail) {
    return res.status(400).json({ message: "Alamat email wajib diisi." });
  }
  const db = getDb();
  const user = db.users.find((u) => u.email === trimmedEmail);
  if (!user) {
    return res.status(404).json({
      message: "Akun dengan email tersebut belum terdaftar (periksa juga huruf besar/kecil).",
    });
  }
  const emailResult = await dispatchVerificationEmail({
    req,
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  });
  return res.json({
    sent: emailResult.sent,
    provider: emailResult.provider,
    email: user.email,
    message: emailResult.sent
      ? `Email verifikasi telah dikirim ulang ke ${user.email}.`
      : `Konfigurasi pengirim email server (SMTP/Resend) belum aktif; silakan cek folder Spam atau langsung lanjut masuk dengan akun ${user.email}.`,
  });
});

// POST /api/auth/forgot-password
router.post("/forgot-password", authLimiter, async (req: Request, res: Response) => {
  try {
    const trimmedEmail = String(req.body?.email || "").trim();
    if (!trimmedEmail) {
      return res.status(400).json({ message: "Alamat email wajib diisi." });
    }
    const db = getDb();
    const user = db.users.find((u) => u.email === trimmedEmail);
    if (!user) {
      return res.status(404).json({
        message: "Akun dengan email tersebut belum terdaftar (periksa kembali penulisan huruf besar/kecil).",
      });
    }

    const baseUrl = resolveFrontendBaseUrl(req);
    const pwdFp = user.passwordHash.slice(0, 12);
    const resetToken = signPasswordResetToken(user.id, user.email, pwdFp);
    const resetLink = `${baseUrl}/login?reset=1&token=${encodeURIComponent(resetToken)}`;

    const emailResult = await sendPasswordResetEmail({
      email: user.email,
      name: user.name,
      resetLink,
    });

    return res.json({
      sent: emailResult.sent,
      provider: emailResult.provider,
      email: user.email,
      message: emailResult.sent
        ? `Tautan atur ulang kata sandi telah dikirim ke ${user.email}. Periksa kotak masuk atau folder Spam.`
        : "Konfigurasi pengirim email server (SMTP/Resend) belum aktif di server sehingga tautan reset belum dapat dikirim ke email.",
    });
  } catch (err) {
    return res.status(500).json({
      message: err instanceof Error ? err.message : "Gagal memproses permintaan reset kata sandi.",
    });
  }
});

// POST /api/auth/reset-password
router.post("/reset-password", authLimiter, async (req: Request, res: Response) => {
  try {
    const token = String(req.body?.token || "").trim();
    const newPassword = String(req.body?.newPassword || "");

    if (!token) {
      return res.status(400).json({ message: "Token reset kata sandi tidak ditemukan." });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: "Kata sandi baru minimal 6 karakter." });
    }

    const decoded = jwt.verify(token, getJwtSecret()) as {
      userId?: string;
      email?: string;
      pwdFp?: string;
      purpose?: string;
    };

    if (decoded.purpose !== "reset_password" || !decoded.userId || !decoded.pwdFp) {
      return res.status(400).json({ message: "Token reset kata sandi tidak valid." });
    }

    const db = getDb();
    const user = db.users.find((u) => u.id === decoded.userId);
    if (!user) {
      return res.status(404).json({ message: "Akun pengguna tidak ditemukan." });
    }

    if (decoded.pwdFp !== user.passwordHash.slice(0, 12)) {
      return res.status(400).json({
        message: "Tautan reset kata sandi sudah pernah digunakan atau tidak lagi berlaku.",
      });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    user.emailVerified = true;
    await saveDbAsync(db);

    return res.json({
      reset: true,
      email: user.email,
      message: "Kata sandi Anda berhasil diperbarui. Silakan masuk menggunakan kata sandi baru.",
    });
  } catch {
    return res.status(400).json({
      message: "Tautan reset kata sandi tidak valid atau sudah kedaluwarsa.",
    });
  }
});

// GET /api/auth/me
router.get("/me", authenticateJWT, (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  const user = db.users.find((u) => u.id === req.user?.userId);
  if (!user) {
    return res.status(404).json({ message: "Pengguna tidak ditemukan." });
  }
  return res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    hasCompletedCvCheck: user.hasCompletedCvCheck,
    createdAt: user.createdAt,
  });
});

export default router;
