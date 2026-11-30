import { Router, Response } from "express";
import { authenticateJWT, AuthenticatedRequest } from "../middlewares/auth";
import { getDb, saveDb } from "../store/dataStore";

const router = Router();

// GET /api/saved-jobs (Daftar ID lowongan tersimpan milik pengguna)
router.get("/", authenticateJWT, (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  const userId = req.user?.userId || "";
  const list = (db.savedJobs || [])
    .filter((s) => s.userId === userId)
    .map((s) => s.jobId);
  return res.json({ jobIds: list });
});

// POST /api/saved-jobs (Simpan bookmark lowongan)
router.post("/", authenticateJWT, (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  const userId = req.user?.userId || "";
  const jobId = String(req.body?.jobId || "").trim();

  if (!jobId) {
    return res.status(400).json({ message: "ID lowongan wajib disertakan." });
  }

  const jobExists = db.jobs.some((j) => j.id === jobId);
  if (!jobExists) {
    return res.status(404).json({ message: "Lowongan tidak ditemukan." });
  }

  db.savedJobs = db.savedJobs || [];
  const exists = db.savedJobs.some((s) => s.userId === userId && s.jobId === jobId);
  if (!exists) {
    db.savedJobs.unshift({
      userId,
      jobId,
      createdAt: new Date().toISOString(),
    });
    saveDb(db);
  }

  const jobIds = db.savedJobs
    .filter((s) => s.userId === userId)
    .map((s) => s.jobId);
  return res.status(201).json({ success: true, jobIds });
});

// DELETE /api/saved-jobs/:jobId (Hapus bookmark lowongan)
router.delete("/:jobId", authenticateJWT, (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  const userId = req.user?.userId || "";
  const jobId = req.params.jobId;

  db.savedJobs = (db.savedJobs || []).filter(
    (s) => !(s.userId === userId && s.jobId === jobId)
  );
  saveDb(db);

  const jobIds = db.savedJobs
    .filter((s) => s.userId === userId)
    .map((s) => s.jobId);
  return res.json({ success: true, jobIds });
});

export default router;
