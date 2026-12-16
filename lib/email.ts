import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { BRAND } from "@/lib/constants";
import { getStorageDir } from "@/lib/env";

export type EmailMessage = {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
};

export type EmailResult = { delivered: boolean; reason?: "not_configured" | "provider_error" };

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export function renderEmailLayout(options: {
  heading: string;
  intro: string;
  bodyHtml: string;
  footer?: string;
}): string {
  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:${BRAND.cream};font-family:Arial,Helvetica,sans-serif;color:${BRAND.ink};">
    <div style="max-width:600px;margin:0 auto;background:${BRAND.white};border-radius:16px;overflow:hidden;border:1px solid ${BRAND.line};">
      <div style="background:${BRAND.purple};padding:24px 28px;">
        <p style="margin:0;font-size:13px;letter-spacing:0.08em;text-transform:uppercase;color:${BRAND.gold};font-weight:bold;">Voice of Our Children</p>
        <h1 style="margin:8px 0 0;font-size:22px;line-height:1.3;color:${BRAND.white};font-weight:bold;">${escapeHtml(options.heading)}</h1>
      </div>
      <div style="padding:28px;">
        <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:${BRAND.ink};">${escapeHtml(options.intro)}</p>
        ${options.bodyHtml}
        ${
          options.footer
            ? `<p style="margin:24px 0 0;padding-top:16px;border-top:1px solid ${BRAND.line};font-size:13px;line-height:1.6;color:${BRAND.muted};">${options.footer}</p>`
            : ""
        }
      </div>
    </div>
  </body>
</html>`;
}

export async function sendEmail(message: EmailMessage): Promise<EmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim() || "Voice of Our Children <no-reply@example.org>";
  const apiUrl = (process.env.RESEND_API_URL?.trim() || "https://api.resend.com").replace(/\/+$/, "");

  if (!apiKey) {
    try {
      const outboxDirectory = path.join(getStorageDir(), "outbox");
      await mkdir(outboxDirectory, { recursive: true });
      const file = path.join(outboxDirectory, `${Date.now()}-${randomUUID()}.json`);
      await writeFile(
        file,
        JSON.stringify({ ...message, from, createdAt: new Date().toISOString() }, null, 2),
        { mode: 0o600 },
      );
      console.warn("[email] RESEND_API_KEY is not set — message recorded in storage/outbox only.");
    } catch (error) {
      console.error("[email] Failed to record message in outbox:", (error as Error).message);
    }
    return { delivered: false, reason: "not_configured" };
  }

  try {
    const response = await fetch(`${apiUrl}/emails`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [message.to],
        subject: message.subject,
        html: message.html,
        text: message.text,
        ...(message.replyTo ? { reply_to: message.replyTo } : {}),
      }),
    });

    if (!response.ok) {
      console.error(`[email] Provider responded with status ${response.status}.`);
      return { delivered: false, reason: "provider_error" };
    }

    return { delivered: true };
  } catch (error) {
    console.error("[email] Provider request failed:", (error as Error).message);
    return { delivered: false, reason: "provider_error" };
  }
}

export function buildPasswordResetEmail(name: string | null, resetUrl: string): EmailMessage["html"] {
  return renderEmailLayout({
    heading: "Reset your password",
    intro: `Hello${name ? ` ${name}` : ""}, we received a request to reset the password for your account.`,
    bodyHtml: `
      <p style="margin:0 0 20px;font-size:15px;line-height:1.6;">Use the button below within the next hour to choose a new password.</p>
      <p style="margin:0 0 20px;"><a href="${escapeHtml(resetUrl)}" style="display:inline-block;background:${BRAND.purple};color:${BRAND.white};text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:bold;font-size:15px;">Reset password</a></p>
      <p style="margin:0;font-size:13px;line-height:1.6;color:${BRAND.muted};">If you did not request this, you can safely ignore this email. The link will expire in 1 hour.</p>
    `,
    footer: "For your safety, never share this link with anyone.",
  });
}

export function buildContactNotificationEmail(input: {
  name?: string | null;
  email?: string | null;
  subject: string;
  message: string;
  reference: string;
}): EmailMessage["html"] {
  return renderEmailLayout({
    heading: "New website enquiry",
    intro: "A visitor has sent a message through the contact form on the website.",
    bodyHtml: `
      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <tr><td style="padding:6px 0;color:${BRAND.muted};width:110px;">Reference</td><td style="padding:6px 0;">${escapeHtml(input.reference)}</td></tr>
        <tr><td style="padding:6px 0;color:${BRAND.muted};">Name</td><td style="padding:6px 0;">${escapeHtml(input.name || "Not provided")}</td></tr>
        <tr><td style="padding:6px 0;color:${BRAND.muted};">Email</td><td style="padding:6px 0;">${escapeHtml(input.email || "Not provided")}</td></tr>
        <tr><td style="padding:6px 0;color:${BRAND.muted};">Subject</td><td style="padding:6px 0;">${escapeHtml(input.subject)}</td></tr>
      </table>
      <div style="margin-top:16px;padding:16px;background:${BRAND.cream};border-radius:12px;font-size:15px;line-height:1.6;white-space:pre-wrap;">${escapeHtml(input.message)}</div>
    `,
    footer: "You can view and manage this enquiry from the admin dashboard.",
  });
}
