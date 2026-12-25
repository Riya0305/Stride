import { NextResponse } from "next/server";
import { withUser } from "@/lib/api";
import { socialFor } from "@/lib/social";

export const GET = () => withUser(async ({ id }) => NextResponse.json(await socialFor(id)));
