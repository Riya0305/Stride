import { NextResponse } from "next/server";
import { withUser } from "@/lib/api";
import { markSeen } from "@/lib/social";

export const POST = () =>
  withUser(async ({ id }) => {
    await markSeen(id);
    return NextResponse.json({ ok: true });
  });
