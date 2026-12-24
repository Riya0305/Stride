import "server-only";
import { NextResponse } from "next/server";
import { currentUser } from "./social";

export const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Runs the handler for a signed-in person, or answers 401. */
export async function withUser(fn: (me: { email: string; id: string }) => Promise<Response>): Promise<Response> {
  try {
    const me = await currentUser();
    if (!me) return fail("Sign in first.", 401);
    return await fn(me);
  } catch (e) {
    console.error(e);
    return fail(e instanceof Error && e.message.startsWith("Database") ? e.message : "Something went wrong.", 500);
  }
}

export async function body<T>(req: Request): Promise<Partial<T>> {
  return (await req.json().catch(() => ({}))) as Partial<T>;
}
