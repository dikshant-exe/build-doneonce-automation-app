import { NextResponse } from "next/server";
import { createRecording } from "@/lib/store";
import { jsonError, messageOf } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: { title?: string; startUrl?: string };
  try {
    body = await req.json();
  } catch {
    body = {};
  }
  try {
    const rec = await createRecording({
      title: body.title?.trim() || "Untitled demonstration",
      startUrl: body.startUrl,
      origin: body.startUrl ? new URL(body.startUrl).origin : undefined,
    });
    return NextResponse.json({
      id: rec.id,
      status: rec.status,
      pairingCode: rec.pairingCode,
      openUrl: `${body.startUrl ?? "/portal"}${body.startUrl ? "&" : "?"}donce_rec=${rec.id}`,
    });
  } catch (err) {
    return jsonError(messageOf(err), 500);
  }
}
