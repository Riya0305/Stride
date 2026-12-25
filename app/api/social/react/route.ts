import { NextResponse } from "next/server";
import { body, fail, withUser } from "@/lib/api";
import { areFriends, sendReaction } from "@/lib/social";
import type { ReactionKind } from "@/lib/social-types";

const KINDS: ReactionKind[] = ["fire", "clap", "muscle", "nudge"];

export const POST = (req: Request) =>
  withUser(async ({ id }) => {
    const { to, kind } = await body<{ to: string; kind: ReactionKind }>(req);
    if (!to || !kind || !KINDS.includes(kind)) return fail("Bad request.");
    if (!(await areFriends(id, to))) return fail("You can only cheer on friends.", 403);
    const err = await sendReaction(id, to, kind);
    return err ? fail(err, 429) : NextResponse.json({ ok: true });
  });
