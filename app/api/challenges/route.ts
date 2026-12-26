import { NextResponse } from "next/server";
import { body, fail, withUser } from "@/lib/api";
import { addDays, dayKey } from "@/lib/dates";
import { areFriends, createChallenge, sendReaction } from "@/lib/social";
import type { Metric } from "@/lib/social-types";

export const POST = (req: Request) =>
  withUser(async ({ id }) => {
    const b = await body<{ title: string; metric: Metric; target: number; days: number; members: string[]; start: string }>(req);
    const title = String(b.title ?? "").trim().slice(0, 60);
    const target = Math.round(Number(b.target));
    const days = Math.round(Number(b.days));
    const members = [...new Set((b.members ?? []).map(String))].slice(0, 20);
    if (!title || !(target >= 1 && target <= 500) || !(days >= 1 && days <= 60) || !["all", "academic", "personal"].includes(String(b.metric))) {
      return fail("Fill in the challenge first.");
    }
    for (const m of members) if (!(await areFriends(id, m))) return fail("You can only add friends.", 403);
    // the creator's "today", sent from their device
    const start = /^\d{4}-\d{2}-\d{2}$/.test(String(b.start)) ? String(b.start) : dayKey();
    const [y, mo, d] = start.split("-").map(Number);
    const end = dayKey(addDays(new Date(y, mo - 1, d), days - 1));
    const ch = await createChallenge({ title, metric: b.metric as Metric, target, start, end, createdBy: id, members: [id, ...members] });
    for (const m of members) await sendReaction(id, m, "challenge", `added you to "${title}"`);
    return NextResponse.json({ id: ch.id });
  });
