import "server-only";
import nodemailer from "nodemailer";

/**
 * Sends email through whichever is set up:
 * - RESEND_API_KEY + NOTIFY_FROM (needs a domain you own), or
 * - GMAIL_USER + GMAIL_APP_PASSWORD (free, from a Gmail address).
 * Returns false when neither is configured.
 */
export function mailReady(): boolean {
  return Boolean((process.env.RESEND_API_KEY && process.env.NOTIFY_FROM) || (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD));
}

let gmail: ReturnType<typeof nodemailer.createTransport> | null = null;

export async function sendEmail(to: string, subject: string, text: string, html?: string): Promise<void> {
  const { RESEND_API_KEY, NOTIFY_FROM, GMAIL_USER, GMAIL_APP_PASSWORD } = process.env;

  if (RESEND_API_KEY && NOTIFY_FROM) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ from: NOTIFY_FROM, to, subject, text, html }),
    });
    if (!res.ok) throw new Error(`Email failed (${res.status})`);
    return;
  }

  if (GMAIL_USER && GMAIL_APP_PASSWORD) {
    gmail ??= nodemailer.createTransport({ service: "gmail", auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD } });
    await gmail.sendMail({ from: `Stride <${GMAIL_USER}>`, to, subject, text, html });
    return;
  }

  throw new Error("Email isn't set up yet.");
}

export function codeEmail(code: string): { subject: string; text: string; html: string } {
  return {
    subject: `${code} is your Stride code`,
    text: `Your Stride sign-in code is ${code}. It works for 10 minutes. If you didn't ask for it, you can ignore this email.`,
    html: `<div style="font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;max-width:420px;margin:0 auto;padding:32px 24px;color:#0e1a3b">
  <div style="font-weight:700;font-size:20px;margin-bottom:24px">→ Stride</div>
  <p style="margin:0 0 12px;font-size:16px">Here's your sign-in code:</p>
  <div style="font-size:36px;font-weight:700;letter-spacing:8px;background:#f5f1e8;border-radius:14px;padding:18px;text-align:center">${code}</div>
  <p style="margin:20px 0 0;font-size:13px;color:#5a6380">It works for 10 minutes. If you didn't ask for it, you can ignore this email.</p>
</div>`,
  };
}
