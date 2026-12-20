import { NextResponse } from "next/server";
import { checkCode, COOKIE, cookieOptions, normalizeEmail, OtpError, signSession } from "@/lib/session";

export async function POST(req: Request) {
  const { email: raw = "", code = "" } = await req.json().catch(() => ({}));
  const email = normalizeEmail(String(raw));
  if (!email || !/^\d{6}$/.test(String(code))) return NextResponse.json({ error: "Enter the 6-digit code." }, { status: 400 });
  try {
    if (!(await checkCode(email, String(code)))) return NextResponse.json({ error: "That code didn't work." }, { status: 401 });
  } catch (e) {
    if (!(e instanceof OtpError)) console.error(e);
    const err = e instanceof OtpError ? e : new OtpError("Something went wrong.", 500);
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  const res = NextResponse.json({ email });
  res.cookies.set(COOKIE, signSession(email), cookieOptions);
  return res;
}
