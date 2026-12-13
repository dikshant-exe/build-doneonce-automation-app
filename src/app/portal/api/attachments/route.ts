import { NextResponse } from "next/server";
import { ATTACHMENT_INDEX } from "@/lib/portal/data";

export const dynamic = "force-dynamic";

/** Explicit attachment identifiers known to the portal — used by preflight. */
export async function GET() {
  return NextResponse.json({ attachments: ATTACHMENT_INDEX, simulation: true });
}
