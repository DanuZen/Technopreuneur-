const SCAM_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  {
    pattern: /\b(transfer\s+(biaya|uang|dana)|biaya\s+(pendaftaran|administrasi|pelatihan|seragam|tiket)|uang\s+jaminan|deposit\s+awal)\b/i,
    reason: "Mengindikasikan permintaan biaya/transfer dari pelamar.",
  },
  {
    pattern: /\b(rekening\s+pribadi|kirim\s+ke\s+dana\/ovo|bayar\s+di\s+muka)\b/i,
    reason: "Meminta pembayaran melalui rekening/dompet pribadi.",
  },
  {
    pattern: /\b(judi\s+online|slot\s+gacor|togel|taruhan\s+bola|skema\s+ponzi|money\s+game)\b/i,
    reason: "Mengandung konten ilegal atau terindikasi penipuan.",
  },
];

export interface ModerationResult {
  allowed: boolean;
  reason?: string;
}

/** Validasi aturan moderasi anti-loker palsu dan penipuan. */
export function moderateJobPosting(input: {
  title?: string;
  description?: string;
}): ModerationResult {
  const title = String(input.title || "").trim();
  const description = String(input.description || "").trim();
  const combined = `${title}\n${description}`;

  if (title.length < 3) {
    return {
      allowed: false,
      reason: "Judul lowongan terlalu singkat (minimal 3 karakter).",
    };
  }

  for (const rule of SCAM_PATTERNS) {
    if (rule.pattern.test(combined)) {
      return {
        allowed: false,
        reason: `Lowongan ditolak oleh sistem moderasi anti-penipuan: ${rule.reason}`,
      };
    }
  }

  return { allowed: true };
}
