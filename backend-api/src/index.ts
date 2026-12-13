import "./instrument";
import * as Sentry from "@sentry/node";
import express, { Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import authRoutes from "./routes/authRoutes";
import jobRoutes from "./routes/jobRoutes";
import applicationRoutes from "./routes/applicationRoutes";
import cvRoutes from "./routes/cvRoutes";
import profileRoutes from "./routes/profileRoutes";
import companyRoutes from "./routes/companyRoutes";
import adminRoutes from "./routes/adminRoutes";
import savedJobRoutes from "./routes/savedJobRoutes";
import { checkAiHealth } from "./services/aiService";
import { isPostgresAvailable } from "./config/db";
import { initDataStore, isSupabaseActive } from "./store/dataStore";

const app = express();
app.set("trust proxy", 1);
const PORT = Number(process.env.PORT || 5000);

app.use(helmet());
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/users", profileRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/cvs", cvRoutes);
app.use("/api/company", companyRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/saved-jobs", savedJobRoutes);

// Health Check (termasuk status konektivitas ke backend-ai & PostgreSQL/Supabase)
app.get("/health", async (_req: Request, res: Response) => {
  const [aiStatus, pgUp] = await Promise.all([
    checkAiHealth(),
    isPostgresAvailable(),
  ]);

  res.json({
    status: "healthy",
    service: "backend-api",
    storageMode: isSupabaseActive()
      ? "supabase-postgresql-prisma"
      : pgUp
      ? "postgresql"
      : "local-json-vault",
    aiService: aiStatus,
    timestamp: new Date().toISOString(),
  });
});

if (Sentry.isInitialized()) {
  Sentry.setupExpressErrorHandler(app);
}

async function bootstrap() {
  await initDataStore();
  app.listen(PORT, () => {
    console.log(`[Backend-API] Server running on http://localhost:${PORT}`);
  });
}

bootstrap();
