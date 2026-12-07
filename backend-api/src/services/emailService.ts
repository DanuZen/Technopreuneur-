import nodemailer from "nodemailer";

export interface SendVerificationEmailParams {
  email: string;
  name: string;
  role: string;
  verifyLink: string;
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

export function buildVerificationEmailHtml(params: {
  name: string;
  role: string;
  verifyLink: string;
}): string {
  const safeName = escapeHtml(params.name || "Pengguna Pasbana");
  const safeRole = escapeHtml(formatRoleLabel(params.role));
  const safeLink = escapeHtml(params.verifyLink);

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Verifikasi Email Akun Pasbana</title>
</head>
<body style="margin:0;padding:0;background-color:#edf2f9;font-family:'Plus Jakarta Sans',Arial,Helvetica,sans-serif;color:#0f2c56;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#edf2f9;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#ffffff;border-radius:24px;overflow:hidden;border:1px solid #dbe3ee;">
          <!-- Header Navy -->
          <tr>
            <td style="background-color:#0f2c56;padding:28px 32px;text-align:left;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td>
                    <span style="display:inline-block;background-color:#ce2731;color:#ffffff;font-size:10px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;padding:5px 12px;border-radius:999px;">
                      VERIFIKASI AKUN BARU
                    </span>
                    <h1 style="margin:14px 0 4px 0;font-size:24px;line-height:1.25;font-weight:800;color:#ffffff;letter-spacing:-0.3px;">
                      Pasbana
                    </h1>
                    <p style="margin:0;font-size:12px;color:#cbd5e1;font-weight:600;">
                      Kerja Pas, Karir Naik Class
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body Content -->
          <tr>
            <td style="padding:32px;">
              <p style="margin:0 0 12px 0;font-size:16px;font-weight:800;color:#0f2c56;">
                Halo, ${safeName}!
              </p>
              <p style="margin:0 0 18px 0;font-size:14px;line-height:1.65;color:#334155;">
                Terima kasih telah mendaftarkan akun sebagai <strong style="color:#0f2c56;">${safeRole}</strong> di platform <strong style="color:#0f2c56;">Pasbana</strong>. Silakan verifikasi alamat email Anda dengan menekan tombol di bawah ini sebelum masuk ke portal:
              </p>

              <!-- CTA Button -->
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:24px 0;">
                <tr>
                  <td align="center" style="border-radius:12px;background-color:#ce2731;">
                    <a href="${safeLink}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:14px 28px;font-size:14px;font-weight:800;color:#ffffff;text-decoration:none;border-radius:12px;">
                      Verifikasi Email Sekarang
                    </a>
                  </td>
                </tr>
              </table>

              <div style="background-color:#f4f7fb;border:1px solid #e2e8f0;border-radius:14px;padding:14px 16px;margin:20px 0;">
                <p style="margin:0 0 6px 0;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.8px;color:#0f2c56;">
                  Tombol tidak bisa diklik?
                </p>
                <p style="margin:0;font-size:12px;line-height:1.5;color:#475569;word-break:break-all;">
                  Salin dan buka tautan berikut di browser Anda:<br />
                  <a href="${safeLink}" style="color:#ce2731;text-decoration:underline;">${safeLink}</a>
                </p>
              </div>

              <p style="margin:0;font-size:12px;line-height:1.6;color:#64748b;">
                Tautan verifikasi ini berlaku selama <strong>24 jam</strong>. Jika Anda tidak merasa melakukan pendaftaran di Pasbana, Anda dapat mengabaikan email ini dengan aman.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:18px 32px;">
              <p style="margin:0;font-size:11px;line-height:1.5;color:#64748b;">
                <strong>Pasbana</strong> &bull; Evaluasi CV Objektif &amp; Pencocokan Karir AI<br />
                Data Anda dilindungi sesuai standar kepatuhan privasi UU PDP No. 27/2022.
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

async function sendViaResend(
  params: SendVerificationEmailParams,
  html: string,
  text: string
): Promise<SendEmailResult> {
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
        to: [params.email],
        subject: "Verifikasi Alamat Email Akun Pasbana Anda",
        html,
        text,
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

async function sendViaSmtp(
  params: SendVerificationEmailParams,
  html: string,
  text: string
): Promise<SendEmailResult> {
  const user = (process.env.SMTP_USER || "").trim();
  const pass = (process.env.SMTP_PASS || "").trim();
  if (!user || !pass) return { sent: false };

  const host = (process.env.SMTP_HOST || "smtp.gmail.com").trim();
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = process.env.SMTP_SECURE !== "false" && port === 465;
  const from = (process.env.SMTP_FROM || "").trim() || `Pasbana <${user}>`;

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
    });

    await transporter.sendMail({
      from,
      to: params.email,
      subject: "Verifikasi Alamat Email Akun Pasbana Anda",
      html,
      text,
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

/** Sends a custom-branded Pasbana verification email via Resend or SMTP (Gmail App Password). */
export async function sendVerificationEmail(
  params: SendVerificationEmailParams
): Promise<SendEmailResult> {
  const html = buildVerificationEmailHtml(params);
  const text = buildVerificationEmailText(params);

  const resendResult = await sendViaResend(params, html, text);
  if (resendResult.sent) return resendResult;

  const smtpResult = await sendViaSmtp(params, html, text);
  if (smtpResult.sent) return smtpResult;

  return {
    sent: false,
    error: smtpResult.error || resendResult.error,
  };
}
