import { NextResponse } from "next/server";
import { body, fail, withUser } from "@/lib/api";
import type { Summary, UserState } from "@/lib/goals";
import { getUser, saveUser } from "@/lib/social";

export const GET = () =>
  withUser(async ({ id }) => {
    const rec = await getUser(id);
    return NextResponse.json({ state: rec?.state ?? null });
  });

export const PUT = (req: Request) =>
  withUser(async ({ id }) => {
    const { state, summary } = await body<{ state: UserState; summary: Summary }>(req);
    if (!state || !summary || !Array.isArray(state.goals) || typeof state.done !== "object") return fail("Bad data.");
    if (JSON.stringify(state).length > 500_000) return fail("That's too much data.", 413);
    summary.name = String(summary.name ?? "").slice(0, 40);
    summary.major = String(summary.major ?? "").slice(0, 60);
    summary.today = (summary.today ?? []).slice(0, 50);
    await saveUser(id, { state, summary, updatedAt: Date.now() });
    return NextResponse.json({ ok: true });
  });
