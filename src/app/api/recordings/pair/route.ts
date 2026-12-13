import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { recordings } from "@/db/schema";
import { jsonError } from "@/lib/api";

export const dynamic = "force-dynamic";

/** The extension exchanges a pairing code shown in the app for the session id. */
export async function POST(req: Request) {
  const code = (req.headers.get("x-donce-pair") ?? "").trim().toUpperCase();
  if (!code) return jsonError("Pairing code required.", 401);
  const [rec] = await db
    .select()
    .from(recordings)
    .where(and(eq(recordings.pairingCode, code), eq(recordings.status, "recording")))
    .limit(1);
  if (!rec) return jsonError("No active teaching session has that code.", 404);
  return NextResponse.json({ id: rec.id, title: rec.title });
}
