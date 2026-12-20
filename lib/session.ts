import "server-only";
import { createHmac, randomInt, timingSafeEqual } from "crypto";
import { db } from "./db";
import { codeEmail, mailReady, sendEmail } from "./mailer";

export const COOKIE = "stride_session";
const MAX_AGE = 30 * 24 * 60 * 60;

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (s) return s;
  if (process.env.NODE_ENV === "production") throw new Error("SESSION_SECRET is not set");
  return "dev-only-secret";
}

const mac = (body: string) => createHmac("sha256", secret()).update(body).digest("base64url");

/** Cookie = base64url(email).expiry.signature */
export function signSession(email: string): string {
  const body = `${Buffer.from(email).toString("base64url")}.${Date.now() + MAX_AGE * 1000}`;
  return `${body}.${mac(body)}`;
}

export function readSession(token: string | undefined): string | null {
  if (!token) return null;
  const cut = token.lastIndexOf(".");
  const body = token.slice(0, cut);
  const sig = Buffer.from(token.slice(cut + 1));
  const want = Buffer.from(mac(body));
  if (sig.length !== want.length || !timingSafeEqual(sig, want)) return null;
  const [id, exp] = body.split(".");
  if (!(Number(exp) > Date.now())) return null;
  return normalizeEmail(Buffer.from(id ?? "", "base64url").toString());
}

export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: MAX_AGE,
};

export function normalizeEmail(raw: string): string | null {
  const e = raw.trim().toLowerCase();
  return e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) ? e : null;
}

// ---------- one-time codes (kept in the database so any server can check them) ----------

interface Pending {
  hash: string;
  exp: number;
  tries: number;
  sentAt: number[];
}

export class OtpError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

const hashCode = (email: string, code: string) => mac(`otp:${email}:${code}`);

/** Emails a code. Without email set up, in local dev only, returns the code so it can be shown on screen. */
export async function sendCode(email: string): Promise<{ devCode?: string }> {
  const key = `otp:${email}`;
  const prev = await db.get<Pending>(key);
  const recent = (prev?.sentAt ?? []).filter((t) => Date.now() - t < 3600_000);
  if (recent.length && Date.now() - recent[recent.length - 1] < 30_000) throw new OtpError("Hang on a few seconds before asking for another code.", 429);
  if (recent.length >= 5) throw new OtpError("Too many codes this hour. Try again a bit later.", 429);

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await db.set(key, { hash: hashCode(email, code), exp: Date.now() + 10 * 60_000, tries: 0, sentAt: [...recent, Date.now()] } satisfies Pending);

  if (mailReady()) {
    const m = codeEmail(code);
    try {
      await sendEmail(email, m.subject, m.text, m.html);
    } catch (e) {
      console.error(e);
      throw new OtpError("Couldn't send the email. Try again in a minute.", 502);
    }
    return {};
  }
  if (process.env.NODE_ENV === "production") throw new OtpError("Email sign-in isn't set up yet.", 503);
  return { devCode: code };
}

export async function checkCode(email: string, code: string): Promise<boolean> {
  const key = `otp:${email}`;
  const p = await db.get<Pending>(key);
  if (!p || !p.hash || p.exp < Date.now()) return false;
  if (p.tries >= 5) throw new OtpError("Too many tries. Ask for a new code.", 429);
  const ok = timingSafeEqual(Buffer.from(p.hash), Buffer.from(hashCode(email, code)));
  await db.set(key, ok ? { ...p, hash: "", exp: 0 } : { ...p, tries: p.tries + 1 });
  return ok;
}
