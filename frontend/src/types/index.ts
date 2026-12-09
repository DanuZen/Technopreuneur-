export type UserRole = "jobseeker" | "employer" | "admin";

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  hasCompletedCvCheck?: boolean;
  createdAt?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
  requiresEmailVerification?: boolean;
  verificationEmailSent?: boolean;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  name: string;
  role: UserRole;
  pdpConsent: boolean;
  legality?: {
    nib?: string;
    npwp?: string;
    sector?: string;
    location?: string;
  };
}

// 5 Dimensi Evaluasi Kualitas CV
export interface CVDimensionScore {
  structure: number; // 0-100
  clarity: number; // 0-100
  measurableImpact: number; // 0-100
  skillRelevance: number; // 0-100
  completeness: number; // 0-100
}

export interface CVProfileData {
  fullName: string;
  headline?: string;
  contactEmail?: string;
  contactPhone?: string;
  city?: string;
  seniorityLevel?: string;
  summary: string;
  education: Array<{
    institution: string;
    degree: string;
    field: string;
    graduationYear: string;
    gpa?: string;
    coursework?: string;
  }>;
  skills: {
    technical: string[];
    soft: string[];
    tools: string[];
  };
  languages?: string[];
  interests?: string[];
  experiences: Array<{
    title: string;
    organization: string;
    period: string;
    description: string;
  }>;
  portfolioProjects?: Array<{
    name: string;
    description: string;
    link?: string;
    role?: string;
    period?: string;
  }>;
}

export interface CVAnalysisResult {
  cvId: string;
  fileName?: string;
  source?: "upload" | "onboarding";
  overallScore: number; // 0-100
  dimensions: CVDimensionScore;
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  profile: CVProfileData;
  isScannedImageWarning?: boolean;
}

// Skema Kuesioner untuk Pencari Kerja yang Belum Punya CV
export interface QuestionnaireData {
  fullName: string;
  email: string;
  phone?: string;
  city?: string;
  educationLevel: "SMK" | "D3" | "S1" | "S2" | "Lainnya";
  institution: string;
  major: string;
  graduationYear: string;
  gpa?: string;
  coursework?: string;
  targetRole: string; // misal: "Frontend Developer", "Digital Marketer"
  technicalSkills: string; // comma separated or text
  toolsSkills?: string;
  softSkills: string;
  languages?: string;
  interests?: string;
  experienceSummary: string; // deskripsi pengalaman magang / organisasi / proyek kuliah
  leadershipOrg?: string;
  leadershipRole?: string;
  leadershipDesc?: string;
  portfolioLink?: string;
}

export interface JobApplicationRequirements {
  requireCvCheck: boolean;
  minAtsScore: number;
  requirePortfolio: boolean;
  requireCertificate: boolean;
  documentNote?: string;
}

// Lowongan Kerja & Hasil Rekomendasi Matching
export interface JobItem {
  id: string;
  title: string;
  companyName: string;
  companyLogo?: string;
  location: string;
  workType: "full-time" | "part-time" | "internship" | "contract" | "remote";
  salaryRange?: string;
  source: "internal" | "jooble";
  externalUrl?: string;
  description: string;
  requiredSkills: string[];
  applicationRequirements?: JobApplicationRequirements;
  postedAt: string;
  matchScore?: number; // 0-100
  matchReason?: string[];
  missingSkills?: string[];
}

export interface MyApplicationItem {
  id: string;
  jobId: string;
  roleApplied: string;
  atsScore: number;
  matchReason: string;
  status: "submitted" | "reviewed" | "shortlisted" | "rejected";
  createdAt: string;
}

