import rateLimit from "express-rate-limit";

/** Rate limiter ketat untuk endpoint autentikasi (login & register). */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    message:
      "Terlalu banyak percobaan autentikasi. Silakan tunggu 15 menit sebelum mencoba lagi.",
  },
});

/** Rate limiter untuk unggah CV dan penyusunan kuesioner onboarding. */
export const cvUploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    message:
      "Batas unggah/analisis CV tercapai (maks 15 kali per 15 menit). Silakan coba lagi sebentar.",
  },
});

/** Rate limiter untuk konsultasi chatbot AI CV. */
export const cvChatLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    message:
      "Terlalu banyak permintaan konsultasi AI dalam waktu singkat. Silakan tunggu beberapa menit.",
  },
});
