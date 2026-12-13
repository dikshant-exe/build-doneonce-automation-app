import { NextResponse } from "next/server";
import { controlRecording, createRecording } from "@/lib/store";
import { normaliseUrl, startWebRecording } from "@/lib/recorder/web";
import { jsonError, messageOf, readJson } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: { title?: string; startUrl?: string; mode?: "portal" | "browser" };
  try {
    body = await readJson(req);
  } catch {
    body = {};
  }
  if ([body.title, body.startUrl].some((v) => v !== undefined && typeof v !== "string")) return jsonError("title and startUrl must be text");
  let startUrl = body.startUrl;
  if (body.mode === "browser" && startUrl) {
    try {
      startUrl = normaliseUrl(startUrl);
    } catch {
      return jsonError("That does not look like a website address.");
    }
  }
  try {
    if (body.mode === "browser" && !startUrl) return jsonError("Enter the website address to record.");
    const rec = await createRecording({
      title: body.title?.trim() || "Untitled demonstration",
      startUrl,
      origin: startUrl ? new URL(startUrl).origin : undefined,
    });
    if (body.mode === "browser") {
      try {
        await startWebRecording(rec.id, startUrl!);
      } catch (err) {
        await controlRecording(rec.id, "discard");
        return jsonError(messageOf(err), 409);
      }
    }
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
