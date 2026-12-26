import { NextResponse } from "next/server";
import { body, fail, withUser } from "@/lib/api";
import { leaveChallenge } from "@/lib/social";

export const POST = (req: Request) =>
  withUser(async ({ id }) => {
    const { challenge } = await body<{ challenge: string }>(req);
    if (!challenge) return fail("Bad request.");
    await leaveChallenge(id, challenge);
    return NextResponse.json({ ok: true });
  });
