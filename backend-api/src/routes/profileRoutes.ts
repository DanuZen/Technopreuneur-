import { Router, Response } from "express";
import { authenticateJWT, AuthenticatedRequest } from "../middlewares/auth";
import { getDb, saveDbAsync } from "../store/dataStore";
import { deleteStoredCvObject } from "../services/storageService";

const router = Router();

// GET /api/profile
router.get("/", authenticateJWT, async (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  const userId = req.user?.userId || "";
  let profile = db.profiles.find((p) => p.userId === userId);

  if (!profile) {
    const user = db.users.find((u) => u.id === userId);
    profile = {
      userId,
      fullName: user?.name || "Pengguna Pasbana",
      headline: "Kandidat Profesional Muda",
      contactEmail: user?.email || "",
      city: "Indonesia",
      seniorityLevel: "Junior / Fresh Graduate",
      summary: "",
      skills: { technical: [], soft: [], tools: [] },
      experiences: [],
      education: [],
    };
    db.profiles.push(profile);
    await saveDbAsync(db);
  }

  return res.json(profile);
});

// PUT /api/profile
router.put("/", authenticateJWT, async (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  const userId = req.user?.userId || "";
  const body = req.body || {};

  const idx = db.profiles.findIndex((p) => p.userId === userId);
  const current =
    idx >= 0
      ? db.profiles[idx]
      : {
          userId,
          fullName: "Pengguna Pasbana",
          headline: "",
          contactEmail: req.user?.email || "",
          city: "Indonesia",
          seniorityLevel: "Junior / Fresh Graduate",
          summary: "",
          skills: { technical: [], soft: [], tools: [] },
          experiences: [],
          education: [],
        };

  const updated = {
    ...current,
    fullName: body.fullName ?? current.fullName,
    headline: body.headline ?? current.headline,
    contactEmail: body.contactEmail ?? current.contactEmail,
    contactPhone:
      body.contactPhone !== undefined ? body.contactPhone : current.contactPhone,
    city: body.city ?? current.city,
    seniorityLevel: body.seniorityLevel ?? current.seniorityLevel,
    summary: body.summary ?? current.summary,
    skills: body.skills ?? current.skills,
    languages: body.languages !== undefined ? body.languages : current.languages,
    interests: body.interests !== undefined ? body.interests : current.interests,
    experiences: body.experiences ?? current.experiences,
    education: body.education ?? current.education,
    portfolioProjects:
      body.portfolioProjects !== undefined
        ? body.portfolioProjects
        : current.portfolioProjects,
  };

  if (idx >= 0) {
    db.profiles[idx] = updated;
  } else {
    db.profiles.push(updated);
  }

  const latestCv = db.cvs.find((c) => c.userId === userId);
  if (latestCv) {
    latestCv.profile = { ...updated };
  }

  const user = db.users.find((u) => u.id === userId);
  if (user && updated.fullName) {
    user.name = updated.fullName;
  }

  await saveDbAsync(db);
  return res.json(updated);
});

// DELETE /api/users/me (UU PDP Right to be Forgotten: hapus akun, CV, file fisik, profil, dan lamaran)
router.delete("/me", authenticateJWT, async (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  const userId = req.user?.userId || "";
  const userIdx = db.users.findIndex((u) => u.id === userId);
  if (userIdx < 0) {
    return res.status(404).json({ message: "Akun pengguna tidak ditemukan." });
  }

  for (const cv of db.cvs.filter((c) => c.userId === userId)) {
    await deleteStoredCvObject(cv.storedFilePath);
  }
  for (const appItem of db.applications.filter((a) => a.userId === userId)) {
    await deleteStoredCvObject(appItem.portfolioStoragePath);
    await deleteStoredCvObject(appItem.certificateStoragePath);
  }

  db.cvs = db.cvs.filter((c) => c.userId !== userId);
  db.profiles = db.profiles.filter((p) => p.userId !== userId);
  db.applications = db.applications.filter((a) => a.userId !== userId);
  db.savedJobs = (db.savedJobs || []).filter((s) => s.userId !== userId);
  db.users = db.users.filter((u) => u.id !== userId);
  await saveDbAsync(db);

  return res.json({
    success: true,
    message: "Akun, dokumen CV, profil, dan riwayat lamaran berhasil dihapus permanen.",
  });
});

export default router;
