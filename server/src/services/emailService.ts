import nodemailer from 'nodemailer';

export interface PasswordResetEmailPayload {
  to: string;
  displayName: string;
  code: string;
  expiresMinutes: number;
}

export interface EmailSendResult {
  sent: boolean;
  provider: 'resend' | 'brevo' | 'smtp' | 'dev_console' | 'none';
  error?: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getAppPublicUrl(): string {
  const configured = process.env.APP_PUBLIC_URL || process.env.FRONTEND_URL || 'https://eraspin.app';
  return configured.replace(/\/+$/, '');
}

function parseFromField(rawFrom: string): { name: string; email: string } {
  const match = rawFrom.match(/^\s*(?:"?([^"<]+?)"?\s*)?<([^>]+)>\s*$/);
  if (match) {
    return {
      name: (match[1] || 'EraSpin').trim(),
      email: match[2].trim(),
    };
  }
  return { name: 'EraSpin', email: rawFrom.trim() };
}

export function isEmailProviderConfigured(): boolean {
  return Boolean(
    process.env.RESEND_API_KEY ||
      process.env.BREVO_API_KEY ||
      (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS)
  );
}

function buildResetEmailContent(payload: PasswordResetEmailPayload): {
  subject: string;
  text: string;
  html: string;
} {
  const safeName = escapeHtml(payload.displayName || 'jugador');
  const spacedCode = payload.code.split('').join(' ');
  const resetUrl = `${getAppPublicUrl()}/reset-password?email=${encodeURIComponent(payload.to)}&code=${encodeURIComponent(payload.code)}`;
  const subject = `${payload.code} es tu código para restablecer tu contraseña de EraSpin`;

  const text = [
    `Hola ${payload.displayName || 'jugador'},`,
    '',
    'Recibimos una solicitud para restablecer la contraseña de tu cuenta en EraSpin.',
    '',
    `Tu código de verificación es: ${payload.code}`,
    `Este código expira en ${payload.expiresMinutes} minutos.`,
    '',
    `Si estás en la web, también puedes abrir este enlace directo:`,
    resetUrl,
    '',
    'Si no solicitaste este cambio, puedes ignorar este correo de forma segura.',
    '— El equipo de EraSpin',
  ].join('\n');

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Restablecer contraseña - EraSpin</title>
</head>
<body style="margin:0;padding:0;background-color:#020617;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#e2e8f0;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#020617;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:460px;background-color:#0f172a;border:1px solid #1e293b;border-radius:24px;overflow:hidden;">
          <tr>
            <td align="center" style="padding:28px 24px 16px;background:linear-gradient(135deg,#831843 0%,#3b0764 55%,#0e7490 100%);">
              <div style="font-size:26px;font-weight:900;letter-spacing:3px;color:#ffffff;">ERASPIN</div>
              <div style="font-size:12px;color:#e2e8f0;margin-top:4px;opacity:0.9;">Restablecer Contraseña</div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 24px 24px;">
              <p style="margin:0 0 12px;font-size:15px;color:#f8fafc;">Hola <strong>${safeName}</strong>,</p>
              <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#cbd5e1;">
                Recibimos una solicitud para cambiar tu contraseña en <strong>EraSpin</strong>. Ingresa el siguiente código de 6 dígitos en la app:
              </p>

              <div style="background-color:#020617;border:1px solid #ec4899;border-radius:16px;padding:18px 16px;text-align:center;margin:0 0 20px;">
                <div style="font-size:11px;text-transform:uppercase;letter-spacing:1.5px;color:#94a3b8;margin-bottom:6px;">Tu código de verificación</div>
                <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:32px;font-weight:900;letter-spacing:6px;color:#ffffff;">${spacedCode}</div>
                <div style="font-size:11px;color:#f472b6;margin-top:8px;">Válido por ${payload.expiresMinutes} minutos</div>
              </div>

              <div style="text-align:center;margin:0 0 22px;">
                <a href="${resetUrl}" style="display:inline-block;background:linear-gradient(90deg,#db2777,#9333ea);color:#ffffff;text-decoration:none;font-weight:700;font-size:13px;padding:12px 24px;border-radius:12px;">
                  Abrir en EraSpin Web
                </a>
              </div>

              <p style="margin:0;font-size:12px;line-height:1.5;color:#64748b;">
                Si no solicitaste restablecer tu contraseña, ignora este mensaje. Tu contraseña actual seguirá funcionando sin cambios.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, text, html };
}

export async function sendPasswordResetEmail(payload: PasswordResetEmailPayload): Promise<EmailSendResult> {
  const { subject, text, html } = buildResetEmailContent(payload);

  // 1. Resend HTTP API (recommended on Railway / cloud hosts where SMTP ports may be restricted)
  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  if (resendApiKey) {
    const from = process.env.MAIL_FROM?.trim() || 'EraSpin <onboarding@resend.dev>';
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [payload.to],
          subject,
          html,
          text,
        }),
      });
      if (!response.ok) {
        const errBody = await response.text().catch(() => '');
        console.error('[emailService/resend] Failed:', response.status, errBody.slice(0, 300));
        return { sent: false, provider: 'resend', error: `Resend HTTP ${response.status}` };
      }
      return { sent: true, provider: 'resend' };
    } catch (err: any) {
      console.error('[emailService/resend] Error:', err?.message);
      return { sent: false, provider: 'resend', error: err?.message || 'Network error' };
    }
  }

  // 2. Brevo HTTP API (free tier over HTTPS)
  const brevoApiKey = process.env.BREVO_API_KEY?.trim();
  if (brevoApiKey) {
    const rawFrom = process.env.MAIL_FROM?.trim() || process.env.BREVO_SENDER_EMAIL?.trim() || 'no-reply@eraspin.app';
    const sender = parseFromField(rawFrom);
    if (process.env.BREVO_SENDER_NAME) {
      sender.name = process.env.BREVO_SENDER_NAME.trim();
    }
    try {
      const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': brevoApiKey,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          sender,
          to: [{ email: payload.to, name: payload.displayName }],
          subject,
          htmlContent: html,
          textContent: text,
        }),
      });
      if (!response.ok) {
        const errBody = await response.text().catch(() => '');
        console.error('[emailService/brevo] Failed:', response.status, errBody.slice(0, 300));
        return { sent: false, provider: 'brevo', error: `Brevo HTTP ${response.status}` };
      }
      return { sent: true, provider: 'brevo' };
    } catch (err: any) {
      console.error('[emailService/brevo] Error:', err?.message);
      return { sent: false, provider: 'brevo', error: err?.message || 'Network error' };
    }
  }

  // 3. SMTP via Nodemailer (e.g. Gmail App Password, Zoho, Brevo SMTP, custom SMTP)
  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  if (smtpHost && smtpUser && smtpPass) {
    const port = Number(process.env.SMTP_PORT) || 587;
    const secure = process.env.SMTP_SECURE === 'true' || port === 465;
    const from = process.env.MAIL_FROM?.trim() || `EraSpin <${smtpUser}>`;
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port,
        secure,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });
      await transporter.sendMail({
        from,
        to: payload.to,
        subject,
        text,
        html,
      });
      return { sent: true, provider: 'smtp' };
    } catch (err: any) {
      console.error('[emailService/smtp] Error:', err?.message);
      return { sent: false, provider: 'smtp', error: err?.message || 'SMTP error' };
    }
  }

  // 4. Local development fallback (never log codes in production!)
  if (process.env.NODE_ENV !== 'production') {
    console.log('\n=======================================================');
    console.log('🔐 [DEV ONLY] EraSpin Password Reset Code');
    console.log(`   Destinatario: ${payload.to}`);
    console.log(`   Código:       ${payload.code} (expira en ${payload.expiresMinutes} min)`);
    console.log('=======================================================\n');
    return { sent: true, provider: 'dev_console' };
  }

  console.error(
    '[emailService] No email provider configured in production. Set RESEND_API_KEY, BREVO_API_KEY, or SMTP_HOST/SMTP_USER/SMTP_PASS.'
  );
  return { sent: false, provider: 'none', error: 'Email provider not configured' };
}

export async function sendBetaTesterAlertEmail(tester: {
  email: string;
  name?: string | null;
}): Promise<void> {
  const adminEmail = (process.env.BETA_ADMIN_EMAIL || 'eraspin.support@gmail.com').trim();
  const safeEmail = escapeHtml(tester.email);
  const safeName = escapeHtml(tester.name || 'Sin nombre');
  const subject = `🤖 Nuevo tester Alpha para EraSpin: ${tester.email}`;
  const text = [
    '¡Nuevo interesado en la Alpha cerrada de EraSpin en Google Play!',
    '',
    `Correo Gmail: ${tester.email}`,
    `Nombre: ${tester.name || 'Sin nombre'}`,
    '',
    'Agrégalo en Google Play Console -> Prueba cerrada -> Verificadores (Jugadores Beta).',
  ].join('\n');
  const html = `
    <div style="font-family:sans-serif;background:#0f172a;color:#e2e8f0;padding:24px;border-radius:16px;max-width:480px;">
      <h2 style="margin:0 0 12px;color:#34d399;">🤖 Nuevo tester para EraSpin Alpha</h2>
      <p style="margin:6px 0;"><strong>Correo Gmail:</strong> ${safeEmail}</p>
      <p style="margin:6px 0;"><strong>Nombre:</strong> ${safeName}</p>
      <p style="margin:16px 0 0;font-size:13px;color:#94a3b8;">
        Agrégalo en <strong>Google Play Console → Prueba cerrada → Verificadores</strong> y compártele acceso a <code>https://play.google.com/apps/testing/com.eraspin.mobile</code>.
      </p>
    </div>
  `;

  const brevoApiKey = process.env.BREVO_API_KEY?.trim();
  if (brevoApiKey) {
    const rawFrom = process.env.MAIL_FROM?.trim() || 'EraSpin <eraspin.support@gmail.com>';
    const sender = parseFromField(rawFrom);
    await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': brevoApiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender,
        to: [{ email: adminEmail, name: 'EraSpin Soporte' }],
        subject,
        htmlContent: html,
        textContent: text,
      }),
    }).catch(() => {});
    return;
  }

  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  if (resendApiKey) {
    const from = process.env.MAIL_FROM?.trim() || 'EraSpin <onboarding@resend.dev>';
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [adminEmail],
        subject,
        html,
        text,
      }),
    }).catch(() => {});
  }
}
