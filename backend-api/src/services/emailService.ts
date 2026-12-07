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
  email?: string;
  logoUrl?: string;
}): string {
  const safeName = escapeHtml(params.name || "Pengguna Pasbana");
  const safeRole = escapeHtml(formatRoleLabel(params.role));
  const safeLink = escapeHtml(params.verifyLink);
  const safeEmail = params.email ? escapeHtml(params.email) : "";
  const publicOrigin = (
    process.env.FRONTEND_URL || "https://pasbana.dann.studio"
  )
    .trim()
    .replace(/\/+$/, "");
  const safeLogoUrl = escapeHtml(
    params.logoUrl || `${publicOrigin}/icon.png`
  );

  const headingFont =
    "'Poppins','Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif";
  const bodyFont =
    "'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif";

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Verifikasi Email Akun Pasbana</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Poppins:wght@600;700;800&display=swap" rel="stylesheet" />
</head>
<body style="margin:0;padding:0;background-color:#edf2f9;font-family:${bodyFont};color:#0f2c56;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#edf2f9;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#ffffff;border-radius:24px;overflow:hidden;border:1px solid #dbe3ee;">
          <!-- Header Navy (Selaras ModalShell Pasbana) -->
          <tr>
            <td style="background-color:#0f2c56;padding:24px 32px 26px 32px;text-align:left;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="padding-bottom:16px;">
                    <span style="display:inline-block;background-color:#ce2731;color:#ffffff;font-family:${bodyFont};font-size:10px;font-weight:800;letter-spacing:1.1px;text-transform:uppercase;padding:5px 12px;border-radius:999px;">
                      Verifikasi Email
                    </span>
                    <span style="display:inline-block;margin-left:6px;background-color:rgba(255,255,255,0.14);color:#ffffff;font-family:${bodyFont};font-size:10px;font-weight:700;letter-spacing:0.9px;text-transform:uppercase;padding:5px 11px;border-radius:999px;">
                      Akun Baru
                    </span>
                  </td>
                </tr>
                <tr>
                  <td>
                    <table role="presentation" cellspacing="0" cellpadding="0">
                      <tr>
                        <td valign="middle" style="padding-right:14px;">
                          <img src="${safeLogoUrl}" width="50" height="50" alt="Logo Pasbana" style="display:block;width:50px;height:50px;border-radius:14px;border:1.5px solid rgba(255,255,255,0.22);background-color:#0f2c56;" />
                        </td>
                        <td valign="middle">
                          <h1 style="margin:0 0 2px 0;font-family:${headingFont};font-size:23px;line-height:1.2;font-weight:800;color:#ffffff;letter-spacing:-0.025em;">
                            Pasbana
                          </h1>
                          <p style="margin:0;font-family:${bodyFont};font-size:12.5px;line-height:1.4;color:#cbd5e1;font-weight:600;">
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
            <td style="padding:30px 32px 28px 32px;">
              <h2 style="margin:0 0 10px 0;font-family:${headingFont};font-size:19px;line-height:1.3;font-weight:700;color:#0f2c56;letter-spacing:-0.02em;">
                Halo, ${safeName}!
              </h2>
              <p style="margin:0 0 20px 0;font-family:${bodyFont};font-size:14px;line-height:1.65;color:#334155;">
                Terima kasih telah mendaftarkan akun di <strong style="color:#0f2c56;">Pasbana</strong>. Sebelum masuk ke portal karir Anda, silakan konfirmasi kepemilikan email melalui tombol di bawah ini.
              </p>

              <!-- Detail Ringkas Akun -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f4f7fb;border:1px solid #e2e8f0;border-radius:16px;margin-bottom:24px;">
                <tr>
                  <td style="padding:14px 18px;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                      ${
                        safeEmail
                          ? `<tr>
                        <td style="padding:4px 0;font-family:${bodyFont};font-size:12px;color:#64748b;font-weight:600;width:128px;">Email Terdaftar</td>
                        <td style="padding:4px 0;font-family:${bodyFont};font-size:12.5px;color:#0f2c56;font-weight:700;word-break:break-all;">${safeEmail}</td>
                      </tr>`
                          : ""
                      }
                      <tr>
                        <td style="padding:4px 0;font-family:${bodyFont};font-size:12px;color:#64748b;font-weight:600;width:128px;">Jenis Akun</td>
                        <td style="padding:4px 0;font-family:${bodyFont};font-size:12.5px;color:#0f2c56;font-weight:700;">${safeRole}</td>
                      </tr>
                      <tr>
                        <td style="padding:4px 0;font-family:${bodyFont};font-size:12px;color:#64748b;font-weight:600;width:128px;">Masa Berlaku</td>
                        <td style="padding:4px 0;font-family:${bodyFont};font-size:12.5px;color:#0f2c56;font-weight:700;">24 jam sejak email dikirim</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- CTA Button -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 24px 0;">
                <tr>
                  <td align="center">
                    <table role="presentation" cellspacing="0" cellpadding="0">
                      <tr>
                        <td align="center" style="border-radius:12px;background-color:#ce2731;">
                          <a href="${safeLink}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:14px 32px;font-family:${headingFont};font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:12px;letter-spacing:-0.01em;">
                            Verifikasi Email Sekarang
                          </a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Fallback Link Box -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;border:1px dashed #cbd5e1;border-radius:14px;margin-bottom:18px;">
                <tr>
                  <td style="padding:14px 18px;">
                    <p style="margin:0 0 5px 0;font-family:${headingFont};font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.8px;color:#0f2c56;">
                      Tombol tidak berfungsi?
                    </p>
                    <p style="margin:0;font-family:${bodyFont};font-size:12px;line-height:1.55;color:#475569;word-break:break-all;">
                      Salin dan buka tautan berikut di browser Anda:<br />
                      <a href="${safeLink}" style="color:#ce2731;font-weight:600;text-decoration:underline;">${safeLink}</a>
                    </p>
                  </td>
                </tr>
              </table>

              <p style="margin:0;font-family:${bodyFont};font-size:12px;line-height:1.6;color:#64748b;">
                Jika Anda tidak merasa melakukan pendaftaran di Pasbana, Anda dapat mengabaikan email ini dengan aman.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:18px 32px;text-align:center;">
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
