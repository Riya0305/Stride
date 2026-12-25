import { NextResponse } from "next/server";
import { body, fail, withUser } from "@/lib/api";
import { areFriends, sendReaction, setBuddy } from "@/lib/social";

export const POST = (req: Request) =>
  withUser(async ({ id }) => {
    const { buddy = null } = await body<{ buddy: string | null }>(req);
    if (buddy && !(await areFriends(id, buddy))) return fail("Buddies have to be friends first.", 403);
    await setBuddy(id, buddy);
    if (buddy) await sendReaction(id, buddy, "muscle", "wants you as their accountability buddy");
    return NextResponse.json({ ok: true });
  });
