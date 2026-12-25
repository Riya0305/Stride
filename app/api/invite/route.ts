import { NextResponse } from "next/server";
import { withUser } from "@/lib/api";
import { getUser, inviterFor, myInviteCode } from "@/lib/social";

/** Public: who sent this invite code. Only their first name and major. */
export async function GET(req: Request) {
  const code = new URL(req.url).searchParams.get("c") ?? "";
  try {
    const id = code ? await inviterFor(code) : null;
    const rec = id ? await getUser(id) : null;
    if (!rec) return NextResponse.json({ error: "This invite doesn't exist anymore." }, { status: 404 });
    return NextResponse.json({ name: rec.summary.name, major: rec.summary.major });
  } catch {
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}

/** Your own invite code. */
export const POST = () => withUser(async ({ id }) => NextResponse.json({ code: await myInviteCode(id) }));
