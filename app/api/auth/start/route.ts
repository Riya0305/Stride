import { NextResponse } from "next/server";
import { normalizeEmail, OtpError, sendCode } from "@/lib/session";

export async function POST(req: Request) {
  const { email: raw = "" } = await req.json().catch(() => ({}));
  const email = normalizeEmail(String(raw));
  if (!email) return NextResponse.json({ error: "That email doesn't look right." }, { status: 400 });
  try {
    const { devCode } = await sendCode(email);
    return NextResponse.json({ email, devCode });
  } catch (e) {
    if (!(e instanceof OtpError)) console.error(e);
    const err = e instanceof OtpError ? e : new OtpError("Something went wrong.", 500);
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
}
