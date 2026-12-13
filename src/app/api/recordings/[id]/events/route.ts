import { NextResponse } from "next/server";
import { appendEvents, getRecording } from "@/lib/store";
import { jsonError, messageOf, readJson } from "@/lib/api";
import { sanitizeEvent } from "@/lib/recorder/events";

export const dynamic = "force-dynamic";

/**
 * Event ingestion. Two admission paths, both explicit:
 *  1. same-origin (the in-app recorder bridge on the local portal), or
 *  2. the paired extension, presenting the session's pairing code.
 * Events are validated and sanitised before storage.
 */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const rec = await getRecording(id);
  if (!rec) return jsonError("Recording not found", 404);

  // Browser writes from the app are same-origin (see src/proxy.ts). The
  // extension must prove it was paired with this session.
  if (req.headers.get("origin")?.startsWith("chrome-extension://") && req.headers.get("x-donce-pair") !== rec.pairingCode) {
    return jsonError("Not paired. Send the session pairing code in x-donce-pair.", 401);
  }
  if (rec.status !== "recording") {
    return jsonError(`Recording is ${rec.status}; events are not accepted.`, 409);
  }

  let body: { events?: unknown[] };
  try {
    body = await readJson(req);
  } catch {
    return jsonError("Invalid JSON body");
  }
  if (!Array.isArray(body.events) || body.events.length === 0) return jsonError("events must be a non-empty array");

  try {
    const sanitised = body.events.map(sanitizeEvent);
    const origin = sanitised[0]?.origin;
    const events = await appendEvents(id, sanitised, origin);
    return NextResponse.json({ accepted: sanitised.length, total: events.length });
  } catch (err) {
    return jsonError(messageOf(err), 400);
  }
}
