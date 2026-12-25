import { NextResponse } from "next/server";
import { body, fail, withUser } from "@/lib/api";
import { unfriend } from "@/lib/social";

export const POST = (req: Request) =>
  withUser(async ({ id }) => {
    const { friend } = await body<{ friend: string }>(req);
    if (!friend) return fail("Bad request.");
    await unfriend(id, friend);
    return NextResponse.json({ ok: true });
  });
