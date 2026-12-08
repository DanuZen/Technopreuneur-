import { jsPDF } from "jspdf";
import { CVProfileData } from "@/types";

export interface HarvardExperienceEntry {
  organization: string;
  location: string;
  roleTitle: string;
  period: string;
  bullets: string[];
}

export interface HarvardLeadershipEntry {
  organization: string;
  location: string;
  roleTitle: string;
  period: string;
  bullets: string[];
}

export function cleanInstitutionName(raw: string): string {
  if (!raw) return "Perguruan Tinggi";
  const cleaned = raw
    .split(/[\r\n;]/)[0]
    ?.replace(/\s*\([^)]*\)\s*$/, "")
    .trim();
  return cleaned && cleaned.length >= 3 ? cleaned : raw.trim();
}

export function formatDegreeAndField(
  degreeRaw: string,
  fieldRaw: string,
  headline?: string
): string {
  const deg = (degreeRaw || "Sarjana (S1)").trim();
  const degUpper = deg.toUpperCase();
  const degFormatted =
    degUpper === "SARJANA" || degUpper === "S1"
      ? "Sarjana (S1)"
      : degUpper === "D3"
      ? "Diploma III (D3)"
      : degUpper === "D4"
      ? "Sarjana Terapan (D4)"
      : degUpper === "S2"
      ? "Magister (S2)"
      : deg;

  const cleanField = (fieldRaw || "").trim();
  const isGenericField =
    !cleanField ||
    cleanField.toLowerCase() === "bidang studi terkait" ||
    cleanField.toLowerCase() === "bidang terkait";

  if (isGenericField) {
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

export function splitExperienceBullets(description: string): string[] {
  const normalized = (description || "")
    .replace(/\r\n/g, "\n")
    .replace(/[•▪◦]/g, "\n")
    .replace(/(?:^|\n)\s*\d+[.)]\s+/g, "\n")
    .trim();

  if (!normalized) return [];

  const chunks = normalized
    .split(/\n+/)
    .flatMap((line) => line.split(/(?<=[a-z0-9)%]\.)\s+(?=[A-Z])/))
    .map((s) => s.replace(/^[-*•\s]+/, "").trim())
    .filter((s) => s.length > 4);

  return chunks;
}

export function getHarvardContactItems(profile: CVProfileData): string[] {
  const city = (profile.city || "Indonesia").trim();
  const email = (profile.contactEmail || "").trim();
  const phone = (profile.contactPhone || "").trim();
  const headline = (profile.headline || "").trim();
  const portfolioLink = (profile.portfolioProjects?.[0]?.link || "").trim();

  return [city, email, phone, headline, portfolioLink].filter(Boolean);
}

export function buildHarvardExperiences(
  profile: CVProfileData
): HarvardExperienceEntry[] {
  const rawList = profile.experiences || [];
  const headline = profile.headline || "Software & Product Engineer";
  const defaultLocation = (profile.city || "Indonesia").trim();

  const isLegacySkillBullets =
    rawList.length > 0 &&
    rawList.every((e) =>
      /^(Bahasa & Framework|Backend & Database|Desain & UI\/UX):/i.test(
        (e.description || "").trim()
      )
    );

  if (rawList.length === 0 || isLegacySkillBullets) {
    const tech = profile.skills?.technical || [];
    const topTech =
      tech.slice(0, 5).join(", ") || "React, Next.js, TypeScript, Flutter";
    return [
      {
        organization: "Pengembangan Produk & Aplikasi Digital",
        location: defaultLocation,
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
        location: defaultLocation,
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
    const isPlaceholderTitle =
      !exp.title || exp.title.startsWith("Pencapaian & Pengalaman #");
    const isPlaceholderOrg =
      !exp.organization ||
      exp.organization === "Riwayat Pengalaman Kandidat" ||
      exp.organization === "Riwayat Kandidat" ||
      exp.organization === "Riwayat CV Kandidat";

    const roleTitle = isPlaceholderTitle
      ? idx === 0
        ? headline
        : `Kontributor Proyek & ${headline}`
      : exp.title.trim();

    const organization = isPlaceholderOrg
      ? "Proyek Pengembangan & Implementasi"
      : exp.organization.trim();

    const period =
      !exp.period || exp.period.toLowerCase() === "terbaru"
        ? idx === 0
          ? "2024 - Sekarang"
          : "2023 - 2024"
        : exp.period.trim();

    const parsedBullets = splitExperienceBullets(exp.description || "");
    const bullets =
      parsedBullets.length > 0
        ? parsedBullets
        : [
            "Melaksanakan pengembangan solusi teknis dan kolaborasi tim secara terukur sesuai standar kebutuhan organisasi.",
          ];

    return {
      organization,
      location: defaultLocation,
      roleTitle,
      period,
      bullets,
    };
  });
}

export function buildHarvardLeadership(
  profile: CVProfileData
): HarvardLeadershipEntry {
  const project = profile.portfolioProjects?.[0];
  const defaultLocation = (profile.city || "Indonesia").trim();
  const projectName =
    project?.name?.trim() || "Pengembangan Portofolio & Proyek Mandiri";
  const rawDesc = (project?.description || "").trim();
  const isPlaceholderDesc =
    !rawDesc || rawDesc.toLowerCase() === "tautan portofolio kandidat";

  const bullets: string[] = [];
  if (!isPlaceholderDesc) {
    bullets.push(...splitExperienceBullets(rawDesc));
  } else {
    bullets.push(
      "Membangun dan mendokumentasikan portofolio karya secara terstruktur dengan standar kualitas profesional serta kesiapan implementasi."
    );
  }

  if (project?.link?.trim()) {
    bullets.push(`Tautan Portofolio: ${project.link.trim()}`);
  }

  if (profile.skills?.soft && profile.skills.soft.length > 0) {
    bullets.push(
      `Menerapkan kompetensi ${profile.skills.soft.join(", ")} dalam kolaborasi tim maupun penyelesaian proyek lintas fungsi.`
    );
  }

  return {
    organization: projectName,
    location: defaultLocation,
    roleTitle:
      project?.role?.trim() ||
      profile.headline?.trim() ||
      "Kontributor & Pengembang Mandiri",
    period: project?.period?.trim() || "Aktif",
    bullets,
  };
}

function sanitizePdfText(str: string): string {
  return (str || "")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2022/g, "•")
    .replace(/[^\x20-\x7E\xA0-\xFF\u2022]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Generates a searchable 1-column Harvard ATS A4 PDF matching AtsCvPreview and triggers browser download. */
export function downloadHarvardCvPdf(profile: CVProfileData): string {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const marginX = 15;
  const bottomLimit = pageHeight - 15;
  const contentWidth = pageWidth - marginX * 2;
  let y = 16.5;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > bottomLimit) {
      doc.addPage();
      y = 16.5;
    }
  };

  const drawSectionHeading = (title: string) => {
    // Keep section heading paired with at least the first lines of its content
    ensureSpace(22);
    y += 3.2;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(sanitizePdfText(title).toUpperCase(), marginX, y);
    y += 1.6;
    doc.setDrawColor(100, 116, 139);
    doc.setLineWidth(0.35);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 4.2;
  };

  const drawRowBetween = (
    leftText: string,
    rightText: string,
    style: "bold" | "italic" | "normal",
    fontSize = 9.5
  ) => {
    const cleanLeft = sanitizePdfText(leftText);
    const cleanRight = sanitizePdfText(rightText);

    // Measure right text with the exact font it will be drawn in
    doc.setFont("helvetica", "normal");
    doc.setFontSize(Math.min(fontSize, 9));
    const rightWidth = cleanRight ? doc.getTextWidth(cleanRight) + 6 : 0;

    doc.setFont("helvetica", style);
    doc.setFontSize(fontSize);
    const maxLeftWidth = Math.max(55, contentWidth - rightWidth);
    const wrappedLeft = doc.splitTextToSize(cleanLeft, maxLeftWidth) as string[];
    const lineH = fontSize >= 9.5 ? 4.3 : 4.0;

    ensureSpace(Math.max(1, wrappedLeft.length) * lineH + 1);
    doc.setTextColor(15, 23, 42);
    doc.text(wrappedLeft, marginX, y);

    if (cleanRight) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(Math.min(fontSize, 9));
      doc.setTextColor(51, 65, 85);
      doc.text(cleanRight, pageWidth - marginX, y, { align: "right" });
    }

    y += Math.max(1, wrappedLeft.length) * lineH;
  };

  const drawBullet = (text: string) => {
    const clean = sanitizePdfText(text);
    if (!clean) return;
    const bulletIndent = 4.6;
    const lineH = 4.0;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.8);
    doc.setTextColor(30, 41, 59);
    const lines = doc.splitTextToSize(
      clean,
      contentWidth - bulletIndent
    ) as string[];
    ensureSpace(lines.length * lineH + 1.2);
    doc.text("\u2022", marginX + 1.4, y);
    doc.text(lines, marginX + bulletIndent, y);
    y += lines.length * lineH + 0.9;
  };

  const drawLabeledParagraph = (
    label: string,
    value: string,
    fontSize = 8.9
  ) => {
    const cleanLabel = sanitizePdfText(label);
    const cleanValue = sanitizePdfText(value);
    if (!cleanLabel && !cleanValue) return;

    const lineH = 4.1;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(fontSize);
    const labelWithSpace = `${cleanLabel} `;
    const labelWidth = doc.getTextWidth(labelWithSpace);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(fontSize);

    const firstLineMaxWidth = Math.max(30, contentWidth - labelWidth);
    const words = cleanValue.split(" ").filter(Boolean);
    const firstLineWords: string[] = [];
    let restStartIdx = words.length;

    for (let i = 0; i < words.length; i += 1) {
      const candidate = [...firstLineWords, words[i]].join(" ");
      if (doc.getTextWidth(candidate) <= firstLineMaxWidth) {
        firstLineWords.push(words[i]);
      } else {
        restStartIdx = i;
        break;
      }
    }

    // If even the first word didn't fit next to label, fall back to standard split
    const firstLineText = firstLineWords.join(" ");
    const remainingText = words.slice(restStartIdx).join(" ");
    const overflowLines = remainingText
      ? (doc.splitTextToSize(remainingText, contentWidth) as string[])
      : [];

    const totalLines = 1 + overflowLines.length;
    ensureSpace(totalLines * lineH + 1.2);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(fontSize);
    doc.setTextColor(15, 23, 42);
    doc.text(labelWithSpace, marginX, y);

    if (firstLineText) {
      doc.setFont("helvetica", "normal");
      doc.setTextColor(30, 41, 59);
      doc.text(firstLineText, marginX + labelWidth, y);
    }

    y += lineH;

    if (overflowLines.length > 0) {
      doc.setFont("helvetica", "normal");
      doc.setTextColor(30, 41, 59);
      doc.text(overflowLines, marginX, y);
      y += overflowLines.length * lineH;
    }

    y += 0.9;
  };

  // 1. Header: Name & Packed Centered Contact Lines (no dangling separators)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15.5);
  doc.setTextColor(15, 23, 42);
  const nameLines = doc.splitTextToSize(
    sanitizePdfText(profile.fullName || "Kandidat Pasbana").toUpperCase(),
    contentWidth
  ) as string[];
  doc.text(nameLines, pageWidth / 2, y, { align: "center" });
  y += nameLines.length * 5.6;

  const contactItems = getHarvardContactItems(profile).map((item) =>
    sanitizePdfText(item)
  );
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.8);
  doc.setTextColor(51, 65, 85);

  const separator = "  \u2022  ";
  const packedContactLines: string[] = [];
  let currentLineItems: string[] = [];

  for (const item of contactItems) {
    const candidate = [...currentLineItems, item].join(separator);
    if (
      currentLineItems.length > 0 &&
      doc.getTextWidth(candidate) > contentWidth - 4
    ) {
      packedContactLines.push(currentLineItems.join(separator));
      currentLineItems = [item];
    } else {
      currentLineItems.push(item);
    }
  }
  if (currentLineItems.length > 0) {
    packedContactLines.push(currentLineItems.join(separator));
  }

  for (const line of packedContactLines) {
    if (doc.getTextWidth(line) > contentWidth) {
      const broken = doc.splitTextToSize(line, contentWidth) as string[];
      doc.text(broken, pageWidth / 2, y, { align: "center" });
      y += broken.length * 3.9;
    } else {
      doc.text(line, pageWidth / 2, y, { align: "center" });
      y += 3.9;
    }
  }

  y += 1.2;
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.5);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 2.2;

  // 2. Education
  const defaultLocation = sanitizePdfText(profile.city || "Indonesia");
  const educationList =
    profile.education && profile.education.length > 0
      ? profile.education
      : [
          {
            institution: "Perguruan Tinggi / Institusi Pendidikan",
            degree: "Sarjana (S1)",
            field: "Teknologi Informasi",
            graduationYear: "2026",
          },
        ];

  drawSectionHeading("Education");
  educationList.forEach((edu, idx) => {
    ensureSpace(14);
    drawRowBetween(
      cleanInstitutionName(edu.institution),
      defaultLocation,
      "bold",
      9.5
    );
    const degreeLabel = formatDegreeAndField(
      edu.degree,
      edu.field,
      profile.headline
    );
    const gpaSuffix = edu.gpa?.trim() ? `. IPK ${edu.gpa.trim()}` : "";
    drawRowBetween(
      `${degreeLabel}${gpaSuffix}`,
      `Lulus ${edu.graduationYear || "2026"}`,
      "italic",
      9
    );
    if (edu.coursework?.trim()) {
      y += 0.4;
      drawLabeledParagraph(
        "Relevant Coursework / Honors:",
        edu.coursework.trim(),
        8.8
      );
    }
    if (idx === 0 && profile.summary) {
      y += 0.4;
      drawLabeledParagraph("Fokus & Kualifikasi:", profile.summary, 8.8);
    } else if (!edu.coursework?.trim()) {
      y += 1.0;
    }
  });

  // 3. Experience
  const harvardExperiences = buildHarvardExperiences(profile);
  if (harvardExperiences.length > 0) {
    drawSectionHeading("Experience");
    harvardExperiences.forEach((exp) => {
      ensureSpace(15);
      drawRowBetween(exp.organization, exp.location, "bold", 9.5);
      drawRowBetween(exp.roleTitle, exp.period, "italic", 9);
      y += 0.6;
      exp.bullets.forEach((b) => drawBullet(b));
      y += 1.4;
    });
  }

  // 4. Leadership & Activities
  const leadership = buildHarvardLeadership(profile);
  drawSectionHeading("Leadership & Activities");
  ensureSpace(15);
  drawRowBetween(leadership.organization, leadership.location, "bold", 9.5);
  drawRowBetween(leadership.roleTitle, leadership.period, "italic", 9);
  y += 0.6;
  leadership.bullets.forEach((b) => drawBullet(b));
  y += 1.0;

  // 5. Skills & Interests
  if (profile.skills) {
    drawSectionHeading("Skills & Interests");
    const languageLine =
      profile.languages && profile.languages.length > 0
        ? profile.languages.join(", ")
        : "Bahasa Indonesia (Fasih), Bahasa Inggris (Profesional)";
    const combinedInterests = [
      ...(profile.interests || []),
      ...(profile.skills.soft || []),
    ].filter((v, idx, arr) => v && arr.indexOf(v) === idx);

    const skillRows: Array<[string, string]> = [
      ["Technical:", profile.skills.technical?.join(", ") || "-"],
      ...(profile.skills.tools && profile.skills.tools.length > 0
        ? ([
            ["Tools & Software:", profile.skills.tools.join(", ")],
          ] as Array<[string, string]>)
        : []),
      ["Language:", languageLine],
      ...(combinedInterests.length > 0
        ? ([
            ["Interests & Competencies:", combinedInterests.join(", ")],
          ] as Array<[string, string]>)
        : []),
    ];

    skillRows.forEach(([label, val]) => {
      drawLabeledParagraph(label, val, 8.9);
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
