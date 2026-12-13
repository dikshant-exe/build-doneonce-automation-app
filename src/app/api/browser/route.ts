import { NextResponse } from "next/server";
import { closeProfile, openProfile, profileOwner } from "@/lib/browser";
import { normaliseUrl } from "@/lib/recorder/web";
import { jsonError, messageOf } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ owner: profileOwner() });
}

/** Open the DoneOnce browser without recording, so you can sign in first. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { action?: string; url?: string };
  try {
    if (body.action === "close") {
      await closeProfile();
    } else {
      const url = normaliseUrl(body.url ?? "");
      const context = await openProfile("signing in");
      const page = context.pages()[0] ?? (await context.newPage());
      await page.goto(url, { waitUntil: "domcontentloaded" });
    }
    return NextResponse.json({ owner: profileOwner() });
  } catch (err) {
    return jsonError(messageOf(err), 409);
  }
}
