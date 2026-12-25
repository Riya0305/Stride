import { NextResponse } from "next/server";
import { body, fail, withUser } from "@/lib/api";
import { befriend, getUser, inviterFor, sendReaction } from "@/lib/social";

export const POST = (req: Request) =>
  withUser(async ({ id }) => {
    const { code, name } = await body<{ code: string; name: string }>(req);
    const from = code ? await inviterFor(code) : null;
    if (!from) return fail("This invite doesn't exist anymore.", 404);
    if (from === id) return fail("That's your own ticket!");
    await befriend(id, from);
    await sendReaction(id, from, "clap", "took your ticket and joined", String(name ?? "").slice(0, 40) || undefined);
    const rec = await getUser(from);
    return NextResponse.json({ name: rec?.summary.name ?? "" });
  });
