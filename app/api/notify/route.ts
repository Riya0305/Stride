import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { mailReady, sendEmail } from "@/lib/mailer";
import { COOKIE, readSession } from "@/lib/session";

/**
 * Sends one reminder by email (Gmail or Resend) or text (Twilio).
 * Keys live in .env.local; see .env.example.
 *
 * Only signed-in people can use it. Still add a rate limit before going public.
 */
export async function POST(req: Request) {
  if (!readSession((await cookies()).get(COOKIE)?.value)) {
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  }
  let body: { channel?: string; to?: string; message?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }
  const { channel, to = "", message = "" } = body;
  const text = message.slice(0, 600);

  if (channel === "email") {
    if (!/^\S+@\S+\.\S+$/.test(to)) return NextResponse.json({ error: "That email doesn't look right." }, { status: 400 });
    if (!mailReady()) return NextResponse.json({ error: "Email isn't set up yet: add GMAIL_USER and GMAIL_APP_PASSWORD." }, { status: 503 });
    try {
      await sendEmail(to, "Your Stride check-in", text);
    } catch {
      return NextResponse.json({ error: "Email failed. Try again in a minute." }, { status: 502 });
    }
    return NextResponse.json({ ok: true });
  }

  if (channel === "sms") {
    const phone = to.replace(/[^\d+]/g, "");
    const e164 = phone.startsWith("+") ? phone : phone.length === 10 ? `+1${phone}` : `+${phone}`;
    if (!/^\+\d{10,15}$/.test(e164)) return NextResponse.json({ error: "That phone number doesn't look right." }, { status: 400 });
    const sid = process.env.TWILIO_ACCOUNT_SID;
    const token = process.env.TWILIO_AUTH_TOKEN;
    const from = process.env.TWILIO_FROM;
    if (!sid || !token || !from) {
      return NextResponse.json(
        { error: "Texting isn't set up yet: add TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and TWILIO_FROM to .env.local." },
        { status: 503 },
      );
    }
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: "POST",
      headers: {
        Authorization: "Basic " + Buffer.from(`${sid}:${token}`).toString("base64"),
        "content-type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ To: e164, From: from, Body: text }),
    });
    if (!res.ok) return NextResponse.json({ error: `Text failed (${res.status}).` }, { status: 502 });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Pick email or text first." }, { status: 400 });
}
