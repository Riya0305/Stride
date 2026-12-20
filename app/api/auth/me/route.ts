import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { COOKIE, readSession } from "@/lib/session";

export async function GET() {
  const email = readSession((await cookies()).get(COOKIE)?.value);
  return NextResponse.json({ email });
}
