import nodemailer from "nodemailer";
import { PASBANA_LOGO_PNG_BASE64 } from "../utils/emailLogoBase64";

const LOGO_CID = "pasbana-logo";

export interface SendVerificationEmailParams {
  email: string;
  name: string;
  role: string;
  verifyLink: string;
  logoUrl?: string;
}

export interface SendPasswordResetEmailParams {
  email: string;
  name: string;
  resetLink: string;
  logoUrl?: string;
}

export interface SendEmailResult {
  sent: boolean;
  provider?: "resend" | "smtp";
  error?: string;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatRoleLabel(role: string): string {
  if (role === "employer" || role === "company") {
    return "Perusahaan / Mitra HR";
  }
  if (role === "admin") {
    return "Administrator";
  }
  return "Pencari Kerja";
}

export function isEmailMailerConfigured(): boolean {
  const hasResend = Boolean((process.env.RESEND_API_KEY || "").trim());
  const hasSmtp = Boolean(
    (process.env.SMTP_USER || "").trim() &&
      (process.env.SMTP_PASS || "").trim()
  );
  return hasResend || hasSmtp;
}

function buildBrandedEmailHtml(opts: {
  docTitle: string;
  primaryBadge: string;
  secondaryBadge: string;
  greetingName: string;
  introHtml: string;
  detailRows: Array<{ label: string; value: string }>;
  ctaLabel: string;
  actionLink: string;
  safetyNote: string;
  logoUrl?: string;
}): string {
  const safeName = escapeHtml(opts.greetingName || "Pengguna Pasbana");
  const safeLink = escapeHtml(opts.actionLink);
  const publicOrigin = (
    process.env.FRONTEND_URL || "https://pasbana.dann.studio"
  )
    .trim()
    .replace(/\/+$/, "");
  const safeLogoUrl = escapeHtml(opts.logoUrl || `cid:${LOGO_CID}`);

  const headingFont =
    "'Poppins','Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif";
  const bodyFont =
    "'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif";

  const filteredRows = opts.detailRows.filter((r) => r.value);
  const detailRowsHtml = filteredRows
    .map((r, idx) => {
      const borderStyle =
        idx < filteredRows.length - 1 ? "border-bottom:1px solid #e2e8f0;" : "";
      return `<tr>
        <td style="padding:10px 0;${borderStyle}">
          <div style="font-family:${bodyFont};font-size:10.5px;line-height:1.3;color:#64748b;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;margin-bottom:3px;">${escapeHtml(r.label)}</div>
          <div style="font-family:${bodyFont};font-size:13.5px;line-height:1.45;color:#0f2c56;font-weight:700;word-break:normal;overflow-wrap:anywhere;">${escapeHtml(r.value)}</div>
        </td>
      </tr>`;
    })
    .join("");

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(opts.docTitle)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Poppins:wght@600;700;800&display=swap" rel="stylesheet" />
</head>
<body style="margin:0;padding:0;background-color:#edf2f9;font-family:${bodyFont};color:#0f2c56;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#edf2f9;padding:16px 10px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;width:100%;background-color:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #dbe3ee;">
          <!-- Header Navy (Selaras ModalShell Pasbana) -->
          <tr>
            <td style="background-color:#0f2c56;padding:20px 20px 22px 20px;text-align:left;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="padding-bottom:14px;">
                    <span style="display:inline-block;background-color:#ce2731;color:#ffffff;font-family:${bodyFont};font-size:10px;font-weight:800;letter-spacing:0.9px;text-transform:uppercase;padding:4px 11px;border-radius:999px;white-space:nowrap;margin-right:6px;margin-bottom:4px;">
                      ${escapeHtml(opts.primaryBadge)}
                    </span>
                    <span style="display:inline-block;background-color:rgba(255,255,255,0.16);color:#ffffff;font-family:${bodyFont};font-size:10px;font-weight:700;letter-spacing:0.8px;text-transform:uppercase;padding:4px 10px;border-radius:999px;white-space:nowrap;margin-bottom:4px;">
                      ${escapeHtml(opts.secondaryBadge)}
                    </span>
                  </td>
                </tr>
                <tr>
                  <td>
                    <table role="presentation" cellspacing="0" cellpadding="0">
                      <tr>
                        <td valign="middle" style="padding-right:12px;">
                          <div style="width:46px;height:46px;border-radius:12px;background-color:#ffffff;padding:4px;box-sizing:border-box;">
                            <img src="${safeLogoUrl}" width="38" height="38" alt="Pasbana" style="display:block;width:38px;height:38px;border:0;outline:none;text-decoration:none;" />
                          </div>
                        </td>
                        <td valign="middle">
                          <h1 style="margin:0 0 2px 0;font-family:${headingFont};font-size:21px;line-height:1.2;font-weight:800;color:#ffffff;letter-spacing:-0.02em;">
                            Pasbana
                          </h1>
                          <p style="margin:0;font-family:${bodyFont};font-size:12px;line-height:1.35;color:#cbd5e1;font-weight:600;">
                            Kerja Pas, Karir Naik Class
                          </p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="height:4px;background-color:#ce2731;font-size:0;line-height:0;">&nbsp;</td>
          </tr>

          <!-- Body Content -->
          <tr>
            <td style="padding:24px 20px 22px 20px;">
              <h2 style="margin:0 0 10px 0;font-family:${headingFont};font-size:18px;line-height:1.3;font-weight:700;color:#0f2c56;letter-spacing:-0.02em;">
                Halo, ${safeName}!
              </h2>
              <p style="margin:0 0 18px 0;font-family:${bodyFont};font-size:13.5px;line-height:1.6;color:#334155;">
                ${opts.introHtml}
              </p>

              <!-- Detail Ringkas (Stacked Mobile-Friendly) -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f4f7fb;border:1px solid #e2e8f0;border-radius:14px;margin-bottom:22px;">
                <tr>
                  <td style="padding:4px 16px;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                      ${detailRowsHtml}
                    </table>
                  </td>
                </tr>
              </table>

              <!-- CTA Button -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 22px 0;">
                <tr>
                  <td align="center">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                      <tr>
                        <td align="center" style="border-radius:12px;background-color:#ce2731;">
                          <a href="${safeLink}" target="_blank" rel="noopener noreferrer" style="display:block;padding:14px 20px;font-family:${headingFont};font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:12px;letter-spacing:-0.01em;text-align:center;">
                            ${escapeHtml(opts.ctaLabel)}
                          </a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Fallback Link Box -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;border:1px dashed #cbd5e1;border-radius:14px;margin-bottom:16px;">
                <tr>
                  <td style="padding:14px 16px;">
                    <p style="margin:0 0 6px 0;font-family:${headingFont};font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.7px;color:#0f2c56;">
                      Tombol tidak berfungsi?
                    </p>
                    <p style="margin:0 0 6px 0;font-family:${bodyFont};font-size:12px;line-height:1.5;color:#475569;">
                      Salin dan buka tautan berikut di browser Anda:
                    </p>
                    <p style="margin:0;font-family:${bodyFont};font-size:11.5px;line-height:1.5;word-break:break-all;overflow-wrap:anywhere;">
                      <a href="${safeLink}" style="color:#ce2731;font-weight:600;text-decoration:underline;">${safeLink}</a>
                    </p>
                  </td>
                </tr>
              </table>

              <p style="margin:0;font-family:${bodyFont};font-size:12px;line-height:1.6;color:#64748b;">
                ${escapeHtml(opts.safetyNote)}
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:16px 20px;text-align:center;">
              <p style="margin:0 0 4px 0;font-family:${headingFont};font-size:11.5px;font-weight:700;color:#0f2c56;">
                Pasbana &bull; Evaluasi CV Objektif &amp; Pencocokan Karir AI
              </p>
              <p style="margin:0;font-family:${bodyFont};font-size:11px;line-height:1.5;color:#64748b;">
                Dilindungi sesuai standar kepatuhan privasi UU PDP No. 27/2022 &bull;
                <a href="${escapeHtml(publicOrigin)}" style="color:#0f2c56;text-decoration:none;font-weight:600;">pasbana.dann.studio</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildVerificationEmailHtml(params: {
  name: string;
  role: string;
  verifyLink: string;
  email?: string;
  logoUrl?: string;
}): string {
  return buildBrandedEmailHtml({
    docTitle: "Verifikasi Email Akun Pasbana",
    primaryBadge: "Verifikasi Email",
    secondaryBadge: "Akun Baru",
    greetingName: params.name,
    introHtml:
      'Terima kasih telah mendaftarkan akun di <strong style="color:#0f2c56;">Pasbana</strong>. Sebelum masuk ke portal karir Anda, silakan konfirmasi kepemilikan email melalui tombol di bawah ini.',
    detailRows: [
      ...(params.email
        ? [{ label: "Email Terdaftar", value: params.email }]
        : []),
      { label: "Jenis Akun", value: formatRoleLabel(params.role) },
      { label: "Masa Berlaku", value: "24 jam sejak email dikirim" },
    ],
    ctaLabel: "Verifikasi Email Sekarang",
    actionLink: params.verifyLink,
    safetyNote:
      "Jika Anda tidak merasa melakukan pendaftaran di Pasbana, Anda dapat mengabaikan email ini dengan aman.",
    logoUrl: params.logoUrl,
  });
}

export function buildVerificationEmailText(params: {
  name: string;
  role: string;
  verifyLink: string;
}): string {
  const roleLabel = formatRoleLabel(params.role);
  return [
    `Halo ${params.name || "Pengguna Pasbana"},`,
    "",
    `Terima kasih telah mendaftar sebagai ${roleLabel} di Pasbana.`,
    "Silakan buka tautan berikut untuk memverifikasi alamat email Anda sebelum masuk:",
    params.verifyLink,
    "",
    "Tautan ini berlaku selama 24 jam.",
    "Jika Anda tidak merasa mendaftar, silakan abaikan email ini.",
    "",
    "Pasbana - Kerja Pas, Karir Naik Class",
  ].join("\n");
}

export function buildPasswordResetEmailHtml(params: {
  name: string;
  email: string;
  resetLink: string;
  logoUrl?: string;
}): string {
  return buildBrandedEmailHtml({
    docTitle: "Atur Ulang Kata Sandi Akun Pasbana",
    primaryBadge: "Reset Kata Sandi",
    secondaryBadge: "Keamanan Akun",
    greetingName: params.name,
    introHtml:
      'Kami menerima permintaan untuk mengatur ulang kata sandi akun <strong style="color:#0f2c56;">Pasbana</strong> Anda. Tekan tombol di bawah ini untuk membuat kata sandi baru.',
    detailRows: [
      { label: "Email Akun", value: params.email },
      { label: "Masa Berlaku", value: "1 jam (sekali pakai)" },
    ],
    ctaLabel: "Atur Ulang Kata Sandi",
    actionLink: params.resetLink,
    safetyNote:
      "Jika Anda tidak pernah meminta reset kata sandi, abaikan email ini. Kata sandi akun Anda tetap aman dan tidak berubah.",
    logoUrl: params.logoUrl,
  });
}

export function buildPasswordResetEmailText(params: {
  name: string;
  resetLink: string;
}): string {
  return [
    `Halo ${params.name || "Pengguna Pasbana"},`,
    "",
    "Kami menerima permintaan reset kata sandi untuk akun Pasbana Anda.",
    "Buka tautan berikut untuk mengatur kata sandi baru (berlaku 1 jam, sekali pakai):",
    params.resetLink,
    "",
    "Jika Anda tidak meminta reset kata sandi, abaikan email ini.",
    "",
    "Pasbana - Kerja Pas, Karir Naik Class",
  ].join("\n");
}

async function sendViaResend(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<SendEmailResult> {
  const apiKey = (process.env.RESEND_API_KEY || "").trim();
  if (!apiKey) return { sent: false };

  const fromEmail =
    (process.env.RESEND_FROM_EMAIL || "").trim() ||
    "Pasbana <onboarding@resend.dev>";

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [params.to],
        subject: params.subject,
        html: params.html,
        text: params.text,
        attachments: [
          {
            filename: "pasbana-logo.png",
            content: PASBANA_LOGO_PNG_BASE64,
            content_id: LOGO_CID,
          },
        ],
      }),
    });
    if (res.ok) {
      return { sent: true, provider: "resend" };
    }
    const errText = await res.text().catch(() => "");
    console.warn("[EmailService] Resend gagal:", res.status, errText);
    return {
      sent: false,
      error: `Resend API (${res.status}): ${errText.slice(0, 160)}`,
    };
  } catch (err) {
    console.error("[EmailService] Resend exception:", err);
    return {
      sent: false,
      error: err instanceof Error ? err.message : "Gagal menghubungi Resend API",
    };
  }
}

async function sendViaSmtp(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<SendEmailResult> {
  const user = (process.env.SMTP_USER || "").trim();
  const rawPass = (process.env.SMTP_PASS || "").trim();
  if (!user || !rawPass) return { sent: false };

  const host = (process.env.SMTP_HOST || "smtp.gmail.com").trim();
  const pass = host.toLowerCase().includes("gmail")
    ? rawPass.replace(/\s+/g, "")
    : rawPass;
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = process.env.SMTP_SECURE !== "false" && port === 465;
  const from = (process.env.SMTP_FROM || "").trim() || `Pasbana <${user}>`;

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });

    await transporter.sendMail({
      from,
      to: params.to,
      subject: params.subject,
      html: params.html,
      text: params.text,
      attachments: [
        {
          filename: "pasbana-logo.png",
          content: Buffer.from(PASBANA_LOGO_PNG_BASE64, "base64"),
          cid: LOGO_CID,
          contentType: "image/png",
        },
      ],
    });
    return { sent: true, provider: "smtp" };
  } catch (err) {
    console.error("[EmailService] SMTP gagal:", err);
    return {
      sent: false,
      error: err instanceof Error ? err.message : "Gagal mengirim via SMTP",
    };
  }
}

async function dispatchConfiguredEmail(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<SendEmailResult> {
  const resendResult = await sendViaResend(params);
  if (resendResult.sent) return resendResult;

  const smtpResult = await sendViaSmtp(params);
  if (smtpResult.sent) return smtpResult;

  return {
    sent: false,
    error: smtpResult.error || resendResult.error,
  };
}

/** Sends a custom-branded Pasbana verification email via Resend or SMTP (Gmail App Password). */
export async function sendVerificationEmail(
  params: SendVerificationEmailParams
): Promise<SendEmailResult> {
  return dispatchConfiguredEmail({
    to: params.email,
    subject: "Verifikasi Alamat Email Akun Pasbana Anda",
    html: buildVerificationEmailHtml(params),
    text: buildVerificationEmailText(params),
  });
}

/** Sends a custom-branded Pasbana password reset email via Resend or SMTP. */
export async function sendPasswordResetEmail(
  params: SendPasswordResetEmailParams
): Promise<SendEmailResult> {
  return dispatchConfiguredEmail({
    to: params.email,
    subject: "Atur Ulang Kata Sandi Akun Pasbana Anda",
    html: buildPasswordResetEmailHtml(params),
    text: buildPasswordResetEmailText(params),
  });
}
