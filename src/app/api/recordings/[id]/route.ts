import { NextResponse } from "next/server";
import { closeProfile, profileOwner } from "@/lib/browser";
import { controlRecording, getRecording, removeEvent } from "@/lib/store";
import { jsonError, messageOf, readJson } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const rec = await getRecording(id);
  if (!rec) return jsonError("Recording not found", 404);
  return NextResponse.json({
    id: rec.id,
    status: rec.status,
    title: rec.title,
    startUrl: rec.startUrl,
    origin: rec.origin,
    pairingCode: rec.pairingCode,
    events: rec.events ?? [],
    createdAt: rec.createdAt,
    stoppedAt: rec.stoppedAt,
  });
}

/** Control: { action: start | pause | resume | stop | discard } or { removeSeq } */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  let body: { action?: string; removeSeq?: number };
  try {
    body = await readJson(req);
  } catch {
    return jsonError("Invalid JSON body");
  }
  try {
    if (typeof body.removeSeq === "number") {
      const events = await removeEvent(id, body.removeSeq);
      return NextResponse.json({ events });
    }
    const allowed = ["start", "pause", "resume", "stop", "discard"];
    if (!body.action || !allowed.includes(body.action)) {
      return jsonError(`action must be one of ${allowed.join(", ")}`);
    }
    if (body.action === "stop" || body.action === "discard") {
      // Give the page a moment to deliver its last action, then close it.
      if (profileOwner() === "teaching") await new Promise((r) => setTimeout(r, 800));
      await closeProfile("teaching");
    }
    const rec = await controlRecording(id, body.action as "start");
    return NextResponse.json({ id: rec.id, status: rec.status, events: rec.events ?? [] });
  } catch (err) {
    return jsonError(messageOf(err), 400);
  }
}
