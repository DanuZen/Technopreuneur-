import {
  AuthResponse,
  LoginPayload,
  RegisterPayload,
  CVAnalysisResult,
  CVProfileData,
  QuestionnaireData,
  JobItem,
  MyApplicationItem,
  User,
} from "@/types";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

class ApiClient {
  private getToken(): string | null {
    if (typeof window !== "undefined") {
      return localStorage.getItem("cm_token");
    }
    return null;
  }

  public getSessionUser(): User | null {
    if (typeof window === "undefined") return null;
    const token = this.getToken();
    if (!token) return null;
    try {
      const raw = localStorage.getItem("cm_user");
      if (!raw) return null;
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  }

  public isAuthenticated(): boolean {
    return Boolean(this.getSessionUser());
  }

  public setToken(token: string): void {
    if (typeof window !== "undefined") {
      localStorage.setItem("cm_token", token);
    }
  }

  public removeToken(): void {
    if (typeof window !== "undefined") {
      localStorage.removeItem("cm_token");
      localStorage.removeItem("cm_user");
      localStorage.removeItem("cm_analysis");
      localStorage.removeItem("cm_history");
      localStorage.removeItem("pasbana_user_profile_detail");
      localStorage.removeItem("pasbana_saved_jobs");
    }
  }

  private clearAccountCachesIfSwitched(nextUserId: string): void {
    if (typeof window === "undefined") return;
    try {
      const prevRaw = localStorage.getItem("cm_user");
      const prev = prevRaw ? (JSON.parse(prevRaw) as { id?: string }) : null;
      if (!prev?.id || prev.id !== nextUserId) {
        localStorage.removeItem("cm_analysis");
        localStorage.removeItem("cm_history");
        localStorage.removeItem("pasbana_user_profile_detail");
        localStorage.removeItem("pasbana_saved_jobs");
      }
    } catch {
      // ignore
    }
  }

  private markUserCvCompletedLocally(): void {
    if (typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem("cm_user");
      if (!raw) return;
      const parsed = JSON.parse(raw) as User;
      parsed.hasCompletedCvCheck = true;
      localStorage.setItem("cm_user", JSON.stringify(parsed));
      window.dispatchEvent(new Event("pasbana:user-updated"));
    } catch {
      // ignore
    }
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      ...(options.headers as Record<string, string>),
    };

    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    if (!(options.body instanceof FormData)) {
      headers["Content-Type"] = "application/json";
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      cache: "no-store",
      ...options,
      headers,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const errorMessage =
        data.message ||
        data.error ||
        `Request gagal dengan status ${response.status}`;
      const err = new Error(errorMessage) as Error & {
        status?: number;
        requiresEmailVerification?: boolean;
        email?: string;
      };
      err.status = response.status;
      if (data.requiresEmailVerification) {
        err.requiresEmailVerification = true;
      }
      if (typeof data.email === "string") {
        err.email = data.email;
      }
      throw err;
    }

    return data as T;
  }

  // Auth Endpoints
  async login(payload: LoginPayload): Promise<AuthResponse> {
    const res = await this.request<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    this.clearAccountCachesIfSwitched(res.user.id);
    this.setToken(res.token);
    if (typeof window !== "undefined") {
      localStorage.setItem("cm_user", JSON.stringify(res.user));
    }
    return res;
  }

  async register(payload: RegisterPayload): Promise<AuthResponse> {
    const res = await this.request<AuthResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    // Pastikan pengguna baru diarahkan ke halaman Login untuk cek/verifikasi email terlebih dahulu
    this.removeToken();
    return res;
  }

  async verifyEmailToken(
    token: string
  ): Promise<{ verified: boolean; email?: string; message?: string }> {
    return this.request<{ verified: boolean; email?: string; message?: string }>(
      `/auth/verify-email?token=${encodeURIComponent(token)}`
    );
  }

  async resendVerification(
    email: string
  ): Promise<{ sent: boolean; email: string; message: string }> {
    return this.request<{ sent: boolean; email: string; message: string }>(
      "/auth/resend-verification",
      {
        method: "POST",
        body: JSON.stringify({ email }),
      }
    );
  }

  async forgotPassword(
    email: string
  ): Promise<{ sent: boolean; email: string; message: string }> {
    return this.request<{ sent: boolean; email: string; message: string }>(
      "/auth/forgot-password",
      {
        method: "POST",
        body: JSON.stringify({ email }),
      }
    );
  }

  async resetPassword(
    token: string,
    newPassword: string
  ): Promise<{ reset: boolean; email?: string; message: string }> {
    return this.request<{ reset: boolean; email?: string; message: string }>(
      "/auth/reset-password",
      {
        method: "POST",
        body: JSON.stringify({ token, newPassword }),
      }
    );
  }

  async getMe(): Promise<User | null> {
    const token = this.getToken();
    if (!token || token.startsWith("demo-session-token")) return null;
    try {
      const me = await this.request<User>("/auth/me");
      if (typeof window !== "undefined") {
        localStorage.setItem("cm_user", JSON.stringify(me));
        window.dispatchEvent(new Event("pasbana:user-updated"));
      }
      return me;
    } catch {
      return null;
    }
  }

  async syncMyCVs(): Promise<CVAnalysisResult[]> {
    const token = this.getToken();
    if (!token || token.startsWith("demo-session-token")) {
      return this.getHistory();
    }

    try {
      const remoteList = await this.request<CVAnalysisResult[]>("/cvs");
      if (Array.isArray(remoteList) && typeof window !== "undefined") {
        localStorage.setItem("cm_history", JSON.stringify(remoteList));
        if (remoteList.length > 0) {
          const current = this.getCurrentAnalysis();
          const matchingCurrent = current
            ? remoteList.find((item) => item.cvId === current.cvId)
            : null;
          localStorage.setItem(
            "cm_analysis",
            JSON.stringify(matchingCurrent || remoteList[0])
          );
          this.markUserCvCompletedLocally();
        } else {
          localStorage.removeItem("cm_analysis");
        }
        window.dispatchEvent(new Event("pasbana:history-updated"));
        return remoteList;
      }
    } catch {
      // Tetap kembalikan cache lokal jika backend sedang offline
    }
    return this.getHistory();
  }

  async updateCvProfile(
    cvId: string,
    profile: CVProfileData
  ): Promise<CVAnalysisResult | null> {
    const token = this.getToken();
    if (!token || token.startsWith("demo-session-token")) return null;
    return this.request<CVAnalysisResult>(`/cvs/${encodeURIComponent(cvId)}/profile`, {
      method: "PUT",
      body: JSON.stringify(profile),
    });
  }

  // CV Endpoints (Option A: Upload CV File)
  async uploadCV(file: File): Promise<CVAnalysisResult> {
    const formData = new FormData();
    formData.append("cv", file);

    try {
      const res = await this.request<CVAnalysisResult>("/cvs/upload", {
        method: "POST",
        body: formData,
      });
      const resultWithFileName: CVAnalysisResult = {
        ...res,
        source: res.source || "upload",
        fileName: res.fileName || file.name,
      };
      this.saveAnalysis(resultWithFileName);
      this.markUserCvCompletedLocally();
      return resultWithFileName;
    } catch (err) {
      const status = (err as Error & { status?: number })?.status;
      const token = this.getToken();
      if ((status && status >= 400) || (token && !token.startsWith("demo-session-token"))) {
        throw err;
      }
      // Fallback local mock simulation only when backend API is unreachable
      const mockResult: CVAnalysisResult = {
        cvId: `cv-${Date.now()}`,
        source: "upload",
        fileName: file.name,
        overallScore: 88,
        dimensions: {
          structure: 92,
          clarity: 86,
          measurableImpact: 84,
          skillRelevance: 90,
          completeness: 88,
        },
        strengths: [
          "Format berkas 1-kolom ATS-friendly terbaca jelas tanpa tabel kompleks.",
          "Memuat kata kunci teknis yang kuat di bidang pengembangan perangkat lunak.",
          "Informasi kontak dan riwayat pendidikan formal tersusun rapi.",
        ],
        weaknesses: [
          "Beberapa poin riwayat kerja belum mencantumkan metrik angka peningkatan.",
          "Belum ada tautan portofolio daring atau repositori GitHub aktif.",
        ],
        recommendations: [
          "Tambahkan angka kuantitatif pada pencapaian proyek (contoh: 'Meningkatkan kecepatan load 35%').",
          "Sertakan tautan profil LinkedIn atau portofolio digital yang dapat diakses rekruter.",
        ],
        profile: {
          fullName: file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ") || "Kandidat Terdaftar",
          headline: "Calon Profesional Muda",
          summary: "Lulusan yang memiliki antusiasme tinggi dalam implementasi teknologi web modern, berorientasi pada pemecahan masalah dan kolaborasi tim.",
          education: [
            {
              institution: "Universitas Negeri Padang",
              degree: "Sarjana (S1)",
              field: "Teknik Informatika",
              graduationYear: "2026",
            },
          ],
          skills: {
            technical: ["React", "Next.js", "TypeScript", "Tailwind CSS", "Git"],
            soft: ["Problem Solving", "Komunikasi Tim", "Manajemen Waktu"],
            tools: ["VS Code", "Figma", "Postman"],
          },
          experiences: [
            {
              title: "Frontend Developer (Proyek Mandiri / Kampus)",
              organization: "Laboratorium Komputasi",
              period: "2024 - 2025",
              description: "Mengembangkan antarmuka aplikasi web berbasis Next.js dengan arsitektur komponen modular dan integrasi RESTful API.",
            },
          ],
        },
      };
      this.saveAnalysis(mockResult);
      return mockResult;
    }
  }

  // CV Endpoints (Option B: Submit Questionnaire for users without CV)
  async submitQuestionnaire(
    data: QuestionnaireData
  ): Promise<CVAnalysisResult> {
    try {
      const res = await this.request<CVAnalysisResult>("/cvs/from-questionnaire", {
        method: "POST",
        body: JSON.stringify(data),
      });
      const resultWithSource: CVAnalysisResult = {
        ...res,
        source: res.source || "onboarding",
      };
      this.saveAnalysis(resultWithSource);
      this.markUserCvCompletedLocally();
      return resultWithSource;
    } catch (err) {
      const status = (err as Error & { status?: number })?.status;
      const token = this.getToken();
      if ((status && status >= 400) || (token && !token.startsWith("demo-session-token"))) {
        throw err;
      }
      // Fallback local ATS generator simulation only when backend is unreachable
      const techSkills = data.technicalSkills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const softSkills = data.softSkills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const mockResult: CVAnalysisResult = {
        cvId: `cv-gen-${Date.now()}`,
        source: "onboarding",
        overallScore: 76,
        dimensions: {
          structure: Math.min(94, 54 + techSkills.length * 10),
          clarity: data.experienceSummary.trim().split(/\s+/).length >= 25 ? 84 : 68,
          measurableImpact: /\d+/.test(data.experienceSummary) ? 86 : 62,
          skillRelevance: 78,
          completeness: data.portfolioLink ? 88 : 72,
        },
        strengths: [
          "Format resume disusun mengikuti standar tata letak ATS industri 100%.",
          "Riwayat pendidikan dan fokus bidang karir terdefinisi secara spesifik.",
          "Keahlian teknis relevan dengan kebutuhan lowongan kerja terkini.",
        ],
        weaknesses: [
          "Pengalaman proyek masih perlu dilengkapi dengan dokumentasi tautan portofolio.",
        ],
        recommendations: [
          "Tambahkan bukti portofolio visual untuk memperkuat kredibilitas teknis.",
          "Perbanyak pengalaman kepemimpinan atau kepanitiaan yang menonjolkan soft skills.",
        ],
        profile: {
          fullName: data.fullName || "Kandidat Pasbana",
          headline: data.targetRole || "Fresh Graduate",
          contactEmail: data.email,
          contactPhone: data.phone || undefined,
          city: data.city || "Indonesia",
          summary: `Lulusan ${data.educationLevel} jurusan ${data.major || "Teknologi"} dari ${data.institution || "Perguruan Tinggi"}, dengan spesialisasi pada posisi ${data.targetRole || "bidang terkait"}. Berkomitmen menerapkan keahlian teknis untuk memberikan dampak nyata pada perusahaan.`,
          education: [
            {
              institution: data.institution || "Perguruan Tinggi Terdaftar",
              degree: data.educationLevel || "S1",
              field: data.major || "Teknologi Informasi",
              graduationYear: data.graduationYear || "2026",
              ...(data.gpa ? { gpa: data.gpa } : {}),
              ...(data.coursework ? { coursework: data.coursework } : {}),
            },
          ],
          skills: {
            technical: techSkills.length > 0 ? techSkills : ["TypeScript", "React", "Tailwind CSS"],
            soft: softSkills.length > 0 ? softSkills : ["Kolaborasi Tim", "Problem Solving"],
            tools: data.toolsSkills
              ? data.toolsSkills.split(",").map((s) => s.trim()).filter(Boolean)
              : ["Git", "GitHub"],
          },
          languages: data.languages
            ? data.languages.split(",").map((s) => s.trim()).filter(Boolean)
            : undefined,
          interests: data.interests
            ? data.interests.split(",").map((s) => s.trim()).filter(Boolean)
            : undefined,
          experiences: [
            {
              title: `Proyek Utama: ${data.targetRole || "Penerapan Solusi"}`,
              organization: data.institution || "Pengalaman Akademik / Kampus",
              period: `${data.graduationYear || "2025"} - Sekarang`,
              description: data.experienceSummary || "Mengerjakan proyek pengembangan dan implementasi sistem dengan efektivitas kerja tim yang solid.",
            },
          ],
          portfolioProjects:
            data.portfolioLink || data.leadershipOrg || data.leadershipDesc
              ? [
                  {
                    name: data.leadershipOrg || "Portofolio & Aktivitas Utama",
                    description: data.leadershipDesc || "Tautan portofolio dan repositori proyek",
                    link: data.portfolioLink,
                    role: data.leadershipRole || undefined,
                    period: "Aktif",
                  },
                ]
              : undefined,
        },
      };
      this.saveAnalysis(mockResult);
      return mockResult;
    }
  }

  // Local Storage Helpers for CV Analysis & Session History
  saveAnalysis(result: CVAnalysisResult): void {
    if (typeof window !== "undefined") {
      localStorage.setItem("cm_analysis", JSON.stringify(result));
      const existing = this.getHistory().filter((item) => item.cvId !== result.cvId);
      const updated = [result, ...existing].slice(0, 20);
      localStorage.setItem("cm_history", JSON.stringify(updated));
      window.dispatchEvent(new Event("pasbana:history-updated"));
    }
  }

  getHistory(): CVAnalysisResult[] {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("cm_history");
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) return parsed as CVAnalysisResult[];
        } catch {
          return [];
        }
      }
    }
    return [];
  }

  getAnalysisById(cvId: string): CVAnalysisResult | null {
    const history = this.getHistory();
    const found = history.find((item) => item.cvId === cvId);
    if (found) return found;
    const current = this.getCurrentAnalysis();
    if (current && current.cvId === cvId) return current;
    return null;
  }

  removeHistory(cvId: string): void {
    if (typeof window !== "undefined") {
      const updated = this.getHistory().filter((item) => item.cvId !== cvId);
      localStorage.setItem("cm_history", JSON.stringify(updated));
      window.dispatchEvent(new Event("pasbana:history-updated"));
    }
  }

  getCurrentAnalysis(): CVAnalysisResult | null {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("cm_analysis");
      if (stored) {
        try {
          return JSON.parse(stored) as CVAnalysisResult;
        } catch {
          return null;
        }
      }
    }
    return null;
  }

  clearAnalysis(): void {
    if (typeof window !== "undefined") {
      localStorage.removeItem("cm_analysis");
    }
  }

  async deleteCV(cvId: string): Promise<void> {
    try {
      await this.request<{ success: boolean }>(`/cvs/${encodeURIComponent(cvId)}`, {
        method: "DELETE",
      });
    } catch {
      // Tetap bersihkan data lokal meskipun sesi sedang offline atau memakai riwayat lokal
    } finally {
      this.removeHistory(cvId);
      const current = this.getCurrentAnalysis();
      if (current && current.cvId === cvId) {
        this.clearAnalysis();
      }
    }
  }

  async deleteAccount(): Promise<void> {
    try {
      await this.request<{ success: boolean }>("/users/me", {
        method: "DELETE",
      });
    } catch (err) {
      const status = (err as Error & { status?: number })?.status;
      if (status && status >= 400 && status < 500 && status !== 401 && status !== 404) {
        throw err;
      }
    } finally {
      if (typeof window !== "undefined") {
        localStorage.removeItem("cm_token");
        localStorage.removeItem("cm_user");
        localStorage.removeItem("cm_analysis");
        localStorage.removeItem("cm_history");
        localStorage.removeItem("pasbana_user_profile_detail");
        localStorage.removeItem("pasbana_saved_jobs");
      }
    }
  }

  getSavedJobIds(): string[] {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("pasbana_saved_jobs");
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  }

  async syncSavedJobIds(): Promise<string[]> {
    const localIds = this.getSavedJobIds();
    const token = this.getToken();
    if (!token || token.startsWith("demo-session-token")) {
      return localIds;
    }

    try {
      const res = await this.request<
        string[] | { jobIds?: string[]; savedJobIds?: string[]; items?: Array<{ jobId: string }> }
      >("/saved-jobs");

      const remoteIds = Array.isArray(res)
        ? res
        : Array.isArray(res.jobIds)
        ? res.jobIds
        : Array.isArray(res.savedJobIds)
        ? res.savedJobIds
        : Array.isArray(res.items)
        ? res.items.map((i) => i.jobId).filter(Boolean)
        : null;

      if (remoteIds && typeof window !== "undefined") {
        localStorage.setItem("pasbana_saved_jobs", JSON.stringify(remoteIds));
        window.dispatchEvent(new Event("pasbana:saved-jobs-updated"));
        return remoteIds;
      }
    } catch {
      // Tetap gunakan localStorage jika endpoint /saved-jobs belum tersedia atau sesi offline
    }
    return localIds;
  }

  toggleSavedJob(jobId: string): string[] {
    if (typeof window !== "undefined") {
      const current = this.getSavedJobIds();
      const willSave = !current.includes(jobId);
      const updated = willSave
        ? [jobId, ...current]
        : current.filter((id) => id !== jobId);

      localStorage.setItem("pasbana_saved_jobs", JSON.stringify(updated));
      window.dispatchEvent(new Event("pasbana:saved-jobs-updated"));

      const token = this.getToken();
      if (token && !token.startsWith("demo-session-token")) {
        const req = willSave
          ? this.request("/saved-jobs", {
              method: "POST",
              body: JSON.stringify({ jobId }),
            })
          : this.request(`/saved-jobs/${encodeURIComponent(jobId)}`, {
              method: "DELETE",
            });
        req.catch(() => {
          // Sinkronisasi backend bersifat best-effort agar UX bookmark tetap responsif
        });
      }

      return updated;
    }
    return [];
  }

  // Interactive CV Evaluation Chat (Connected to backend-ai /internal/v1/cv/chat)
  async chatCV(payload: {
    cvId: string;
    question: string;
    overallScore: number;
    dimensions: CVAnalysisResult["dimensions"];
    strengths: string[];
    weaknesses: string[];
    recommendations: string[];
  }): Promise<{ answer: string; status?: string }> {
    return this.request<{ answer: string; status?: string }>("/cvs/chat", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  // Jobs & Recommendations
  async getRecommendedJobs(): Promise<JobItem[]> {
    return this.request<JobItem[]>("/jobs/recommendations");
  }

  async getJobs(params?: {
    keyword?: string;
    location?: string;
    workType?: string;
  }): Promise<JobItem[]> {
    const searchParams = new URLSearchParams();
    if (params?.keyword) searchParams.set("keyword", params.keyword);
    if (params?.location) searchParams.set("location", params.location);
    if (params?.workType) searchParams.set("workType", params.workType);

    const queryString = searchParams.toString();
    const endpoint = queryString ? `/jobs?${queryString}` : "/jobs";
    return this.request<JobItem[]>(endpoint);
  }

  async applyJob(
    jobId: string,
    payload?:
      | string
      | {
          coverLetter?: string;
          applicantPhone?: string;
          applicantCity?: string;
          portfolioUrl?: string;
          certificateTitle?: string;
          portfolioFile?: File | null;
          certificateFile?: File | null;
        }
  ): Promise<{ success: boolean }> {
    if (!payload || typeof payload === "string") {
      return this.request<{ success: boolean }>("/applications", {
        method: "POST",
        body: JSON.stringify({ jobId, coverLetter: payload }),
      });
    }

    const formData = new FormData();
    formData.append("jobId", jobId);
    if (payload.coverLetter) formData.append("coverLetter", payload.coverLetter);
    if (payload.applicantPhone) formData.append("applicantPhone", payload.applicantPhone);
    if (payload.applicantCity) formData.append("applicantCity", payload.applicantCity);
    if (payload.portfolioUrl) formData.append("portfolioUrl", payload.portfolioUrl);
    if (payload.certificateTitle) formData.append("certificateTitle", payload.certificateTitle);
    if (payload.portfolioFile) formData.append("portfolioFile", payload.portfolioFile);
    if (payload.certificateFile) formData.append("certificateFile", payload.certificateFile);

    return this.request<{ success: boolean }>("/applications", {
      method: "POST",
      body: formData,
    });
  }

  async openApplicationAttachment(
    applicationId: string,
    type: "portfolio" | "certificate",
    fallbackFileName?: string
  ): Promise<void> {
    const endpoint = `/applications/${encodeURIComponent(
      applicationId
    )}/attachments/${type}`;
    const meta = await this.request<{ url?: string | null; fileName?: string }>(
      `${endpoint}?mode=url`
    );
    if (meta?.url) {
      window.open(meta.url, "_blank", "noopener,noreferrer");
      return;
    }

    const token = this.getToken();
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!response.ok) {
      throw new Error("Gagal mengunduh berkas lampiran pelamar.");
    }
    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = meta?.fileName || fallbackFileName || `${type}-lampiran`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
  }

  async getMyApplications(): Promise<MyApplicationItem[]> {
    try {
      return await this.request<MyApplicationItem[]>("/applications/me");
    } catch {
      return [];
    }
  }

  // Jobseeker Profile CRUD
  async getProfile<T = Record<string, unknown>>(): Promise<T> {
    return this.request<T>("/profile");
  }

  async updateProfile<T = Record<string, unknown>>(payload: T): Promise<T> {
    return this.request<T>("/profile", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  }

  // Company Endpoints (Employer)
  async getCompanyJobs<T = unknown[]>(): Promise<T> {
    return this.request<T>("/company/jobs");
  }

  async createCompanyJob<T = unknown>(payload: {
    title: string;
    location: string;
    type: string;
    salaryRange?: string;
    description?: string;
    requiredSkills?: string[] | string;
    applicationRequirements?: {
      requireCvCheck: boolean;
      minAtsScore: number;
      requirePortfolio: boolean;
      requireCertificate: boolean;
      documentNote?: string;
    };
  }): Promise<T> {
    return this.request<T>("/company/jobs", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async updateCompanyJob<T = unknown>(
    jobId: string,
    payload: {
      title?: string;
      location?: string;
      type?: string;
      salaryRange?: string;
      description?: string;
      requiredSkills?: string[] | string;
      applicationRequirements?: {
        requireCvCheck: boolean;
        minAtsScore: number;
        requirePortfolio: boolean;
        requireCertificate: boolean;
        documentNote?: string;
      };
      active?: boolean;
    }
  ): Promise<T> {
    return this.request<T>(`/company/jobs/${encodeURIComponent(jobId)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  }

  async deleteCompanyJob<T = unknown>(jobId: string): Promise<T> {
    return this.request<T>(`/company/jobs/${encodeURIComponent(jobId)}`, {
      method: "DELETE",
    });
  }

  async toggleCompanyJob<T = unknown>(jobId: string, active: boolean): Promise<T> {
    return this.request<T>(`/company/jobs/${encodeURIComponent(jobId)}`, {
      method: "PATCH",
      body: JSON.stringify({ active }),
    });
  }

  async getCompanyApplicants<T = unknown[]>(status?: string): Promise<T> {
    const query = status && status !== "all" ? `?status=${encodeURIComponent(status)}` : "";
    return this.request<T>(`/company/applicants${query}`);
  }

  async updateCompanyApplicantStatus<T = unknown>(
    applicantId: string,
    status: "reviewed" | "shortlisted" | "rejected"
  ): Promise<T> {
    return this.request<T>(`/company/applicants/${applicantId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  }

  async getCompanyProfile<T = Record<string, unknown>>(): Promise<T> {
    return this.request<T>("/company/profile");
  }

  async updateCompanyProfile<T = Record<string, unknown>>(payload: T): Promise<T> {
    return this.request<T>("/company/profile", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  }

  // Admin Endpoints (Aggregate, Partner Audit, Standards, Executive Reports)
  async getAdminOverview<T = Record<string, unknown>>(): Promise<T> {
    return this.request<T>("/admin/overview");
  }

  async getAdminPartners<T = unknown[]>(): Promise<T> {
    return this.request<T>("/admin/partners");
  }

  async auditAdminPartner<T = unknown>(
    partnerId: string,
    payload: { status: "verified" | "pending" | "incomplete"; note?: string }
  ): Promise<T> {
    return this.request<T>(`/admin/partners/${partnerId}/audit`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  }

  async getAdminStandards<T = Record<string, unknown>>(): Promise<T> {
    return this.request<T>("/admin/standards");
  }

  async updateAdminStandards<T = Record<string, unknown>>(payload: {
    minAtsScore: number;
    maxCvSizeMb: number;
    slaSeconds: number;
    allowedFormat: "pdf_docx" | "pdf_only";
    blindScreeningRequired: boolean;
    requireFullLegality: boolean;
    retentionDays: string;
  }): Promise<T> {
    return this.request<T>("/admin/standards", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  }

  async getAdminReport<T = Record<string, unknown>>(
    period: "bulan" | "kuartal" | "tahun" = "bulan"
  ): Promise<T> {
    return this.request<T>(`/admin/reports?period=${encodeURIComponent(period)}`);
  }
}

export const api = new ApiClient();

