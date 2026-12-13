import { NextResponse } from "next/server";
import { compileRecording } from "@/lib/compile";
import { createWorkflowFromSpec, getRecording } from "@/lib/store";
import { jsonError, messageOf, readJson } from "@/lib/api";

export const dynamic = "force-dynamic";

/** Deterministic compilation: recorded events -> validated, editable workflow. */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const rec = await getRecording(id);
  if (!rec) return jsonError("Recording not found", 404);
  if (rec.status === "recording") return jsonError("Stop the recording before compiling.", 409);

  let body: { name?: string };
  try {
    body = await readJson(req);
  } catch {
    body = {};
  }

  try {
    const result = compileRecording({
      recordingId: rec.id,
      events: (rec.events ?? []) as unknown[],
      startUrl: rec.startUrl ?? undefined,
      origin: rec.origin ?? undefined,
      name: body.name,
    });
    if ("error" in result) return jsonError(result.error, 422);
    const wf = await createWorkflowFromSpec(result.spec, { recordingId: rec.id, note: "Compiled from demonstration" });
    return NextResponse.json({
      workflowId: wf.id,
      spec: result.spec,
      notes: result.notes,
      warnings: result.warnings,
    });
  } catch (err) {
    return jsonError(messageOf(err), 500);
  }
}
