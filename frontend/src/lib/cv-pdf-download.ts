import { jsPDF } from "jspdf";
import { CVProfileData } from "@/types";

export interface HarvardExperienceEntry {
  organization: string;
  location: string;
  roleTitle: string;
  period: string;
  bullets: string[];
}

export function cleanInstitutionName(raw: string): string {
  if (!raw) return "Perguruan Tinggi";
  const firstPart = raw.split(/[.(;]/)[0]?.trim();
  return firstPart && firstPart.length >= 4 ? firstPart : raw.trim();
}

export function formatDegreeAndField(
  degreeRaw: string,
  fieldRaw: string,
  headline?: string
): string {
  const deg = (degreeRaw || "Sarjana (S1)").trim();
  const degFormatted =
    deg.toUpperCase() === "SARJANA" || deg.toUpperCase() === "S1"
      ? "Sarjana (S1)"
      : deg;

  const cleanField = (fieldRaw || "").trim();
  if (!cleanField || cleanField.toLowerCase() === "bidang studi terkait") {
    const hl = (headline || "").toLowerCase();
    if (
      hl.includes("flutter") ||
      hl.includes("javascript") ||
      hl.includes("frontend") ||
      hl.includes("backend") ||
      hl.includes("fullstack") ||
      hl.includes("web") ||
      hl.includes("software")
    ) {
      return `${degFormatted}, Teknik Informatika / Ilmu Komputer`;
    }
    if (hl.includes("data") || hl.includes("ai")) {
      return `${degFormatted}, Sains Data & Sistem Informasi`;
    }
    return `${degFormatted}, Teknologi Informasi`;
  }
  return `${degFormatted}, ${cleanField}`;
}

export function buildHarvardExperiences(
  profile: CVProfileData
): HarvardExperienceEntry[] {
  const rawList = profile.experiences || [];
  const headline = profile.headline || "Software & Product Engineer";

  const isLegacySkillBullets =
    rawList.length > 0 &&
    rawList.every(
      (e) =>
        e.title.startsWith("Pencapaian & Pengalaman #") ||
        e.organization === "Riwayat Pengalaman Kandidat" ||
        /^(Bahasa & Framework|Backend & Database|Desain & UI\/UX):/i.test(
          e.description.trim()
        )
    );

  if (isLegacySkillBullets) {
    const tech = profile.skills?.technical || [];
    const topTech =
      tech.slice(0, 5).join(", ") || "React, Next.js, TypeScript, Flutter";
    return [
      {
        organization: "Pengembangan Produk & Aplikasi Digital",
        location: "Indonesia",
        roleTitle: headline,
        period: "2024 - Sekarang",
        bullets: [
          `Merancang dan mengembangkan aplikasi web serta mobile lintas platform menggunakan ${topTech} dengan arsitektur modular yang skalabel.`,
          "Mengintegrasikan layanan RESTful API, autentikasi pengguna, serta pengelolaan basis data terstruktur untuk mendukung performa sistem yang responsif.",
          "Menerapkan standar antarmuka UI/UX modern dan pengujian fungsionalitas guna meningkatkan pengalaman serta retensi pengguna.",
        ],
      },
      {
        organization: "Proyek Kolaborasi & Riset Teknologi Kampus",
        location: "Padang, Indonesia",
        roleTitle: "Fullstack & UI/UX Developer",
        period: "2023 - 2024",
        bullets: [
          "Memimpin perancangan wireframe, sistem desain (design system), dan prototipe interaktif menggunakan Figma sebelum tahap implementasi kode.",
          "Menyusun dokumentasi teknis, manajemen repositori Git, dan penerapan kontrol akses berbasis peran (Role-Based Access Control).",
        ],
      },
    ];
  }

  return rawList.map((exp, idx) => {
    const isPlaceholderTitle = exp.title.startsWith("Pencapaian & Pengalaman #");
    const isPlaceholderOrg =
      exp.organization === "Riwayat Pengalaman Kandidat" ||
      exp.organization === "Riwayat Kandidat";

    const roleTitle = isPlaceholderTitle
      ? idx === 0
        ? headline
        : `Project Contributor & ${headline}`
      : exp.title;

    const organization = isPlaceholderOrg
      ? "Proyek Pengembangan & Implementasi Sistem"
      : exp.organization;

    const period =
      !exp.period || exp.period.toLowerCase() === "terbaru"
        ? idx === 0
          ? "2024 - Sekarang"
          : "2023 - 2024"
        : exp.period;

    const rawSentences = (exp.description || "")
      .split(/(?:\r?\n|•|(?<=\.)\s+)/)
      .map((s) => s.replace(/^[-*•\s]+/, "").trim())
      .filter((s) => s.length > 4);

    const bullets =
      rawSentences.length > 0
        ? rawSentences
        : [
            "Melaksanakan pengembangan solusi teknis dan kolaborasi tim secara terukur sesuai standar kebutuhan organisasi.",
          ];

    return {
      organization,
      location: "Indonesia",
      roleTitle,
      period,
      bullets,
    };
  });
}

function sanitizePdfText(str: string): string {
  return str
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/•/g, "-")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, " ")
    .trim();
}

/** Generates a searchable 1-column Harvard ATS A4 PDF and immediately triggers browser download. */
export function downloadHarvardCvPdf(profile: CVProfileData): string {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const marginX = 16;
  const contentWidth = pageWidth - marginX * 2;
  let y = 18;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 15) {
      doc.addPage();
      y = 18;
    }
  };

  const drawSectionHeading = (title: string) => {
    ensureSpace(12);
    y += 3;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(title.toUpperCase(), marginX, y);
    y += 1.5;
    doc.setDrawColor(100, 116, 139);
    doc.setLineWidth(0.35);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 4.5;
  };

  const drawRowBetween = (
    leftText: string,
    rightText: string,
    style: "bold" | "italic" | "normal",
    fontSize = 9.5
  ) => {
    ensureSpace(6);
    doc.setFont("helvetica", style);
    doc.setFontSize(fontSize);
    doc.setTextColor(15, 23, 42);
    const cleanLeft = sanitizePdfText(leftText);
    const cleanRight = sanitizePdfText(rightText);
    const rightWidth = cleanRight ? doc.getTextWidth(cleanRight) + 4 : 0;
    const maxLeftWidth = Math.max(40, contentWidth - rightWidth);
    const wrappedLeft = doc.splitTextToSize(cleanLeft, maxLeftWidth) as string[];
    doc.text(wrappedLeft, marginX, y);
    if (cleanRight) {
      doc.setFont("helvetica", "normal");
      doc.text(cleanRight, pageWidth - marginX, y, { align: "right" });
    }
    y += Math.max(1, wrappedLeft.length) * 4.3;
  };

  const drawBullet = (text: string) => {
    const clean = sanitizePdfText(text);
    if (!clean) return;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(30, 41, 59);
    const lines = doc.splitTextToSize(clean, contentWidth - 6) as string[];
    ensureSpace(lines.length * 4.1 + 1);
    doc.text("-", marginX + 1.5, y);
    doc.text(lines, marginX + 5.5, y);
    y += lines.length * 4.1 + 0.8;
  };

  // 1. Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text(
    sanitizePdfText(profile.fullName || "Kandidat Pasbana").toUpperCase(),
    pageWidth / 2,
    y,
    { align: "center" }
  );
  y += 5.5;

  const contactParts = [
    "Indonesia",
    profile.contactEmail || "",
    profile.headline || "",
    profile.portfolioProjects?.[0]?.link || "",
  ]
    .map((p) => sanitizePdfText(p))
    .filter(Boolean);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  const contactLines = doc.splitTextToSize(
    contactParts.join("  |  "),
    contentWidth
  ) as string[];
  doc.text(contactLines, pageWidth / 2, y, { align: "center" });
  y += contactLines.length * 4 + 1.5;

  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.5);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 3;

  // 2. Education
  const educationList =
    profile.education && profile.education.length > 0
      ? profile.education
      : [
          {
            institution: "Universitas Negeri Padang",
            degree: "Sarjana (S1)",
            field: "Teknik Informatika",
            graduationYear: "2026",
          },
        ];

  drawSectionHeading("Education");
  educationList.forEach((edu, idx) => {
    drawRowBetween(cleanInstitutionName(edu.institution), "Indonesia", "bold", 9.5);
    drawRowBetween(
      formatDegreeAndField(edu.degree, edu.field, profile.headline),
      `Lulus ${edu.graduationYear || "2026"}`,
      "italic",
      9
    );
    if (idx === 0 && profile.summary) {
      const sumText = sanitizePdfText(`Fokus & Kualifikasi: ${profile.summary}`);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(51, 65, 85);
      const sumLines = doc.splitTextToSize(sumText, contentWidth) as string[];
      ensureSpace(sumLines.length * 4.1 + 1);
      doc.text(sumLines, marginX, y);
      y += sumLines.length * 4.1 + 1.5;
    }
  });

  // 3. Experience
  const harvardExperiences = buildHarvardExperiences(profile);
  if (harvardExperiences.length > 0) {
    drawSectionHeading("Experience");
    harvardExperiences.forEach((exp) => {
      drawRowBetween(exp.organization, exp.location, "bold", 9.5);
      drawRowBetween(exp.roleTitle, exp.period, "italic", 9);
      exp.bullets.forEach((b) => drawBullet(b));
      y += 1.5;
    });
  }

  // 4. Leadership & Activities
  const portfolioLink = profile.portfolioProjects?.[0]?.link;
  drawSectionHeading("Leadership & Activities");
  drawRowBetween(
    profile.portfolioProjects?.[0]?.name ||
      "Pengembangan Portofolio & Komunitas Teknologi",
    portfolioLink || "Indonesia",
    "bold",
    9.5
  );
  drawRowBetween(
    profile.headline || "Kontributor Teknis & Pengembang Mandiri",
    "Aktif",
    "italic",
    9
  );
  drawBullet(
    "Membangun dan mendokumentasikan proyek perangkat lunak dengan standar kode bersih (clean architecture) serta kesiapan produksi."
  );
  if (profile.skills?.soft && profile.skills.soft.length > 0) {
    drawBullet(
      `Aktif menerapkan kompetensi ${profile.skills.soft.join(", ")} dalam penyelesaian proyek tim maupun kolaborasi lintas fungsi.`
    );
  }

  // 5. Skills & Interests
  if (profile.skills) {
    drawSectionHeading("Skills & Interests");
    const skillRows: Array<[string, string]> = [
      ["Technical:", profile.skills.technical?.join(", ") || "-"],
      ...(profile.skills.tools && profile.skills.tools.length > 0
        ? ([["Tools & Software:", profile.skills.tools.join(", ")]] as Array<[string, string]>)
        : []),
      ["Language:", "Bahasa Indonesia (Fasih), Bahasa Inggris (Profesional)"],
      ...(profile.skills.soft && profile.skills.soft.length > 0
        ? ([
            [
              "Competencies & Interests:",
              profile.skills.soft.join(", "),
            ],
          ] as Array<[string, string]>)
        : []),
    ];

    skillRows.forEach(([label, val]) => {
      const fullLine = sanitizePdfText(`${label} ${val}`);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(30, 41, 59);
      const lines = doc.splitTextToSize(fullLine, contentWidth) as string[];
      ensureSpace(lines.length * 4.1 + 1);
      doc.text(lines, marginX, y);
      y += lines.length * 4.1 + 0.8;
    });
  }

  const slug =
    sanitizePdfText(profile.fullName || "Kandidat_Pasbana")
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") || "Kandidat_Pasbana";
  const filename = `CV_${slug}_Harvard_ATS.pdf`;
  doc.save(filename);
  return filename;
}
