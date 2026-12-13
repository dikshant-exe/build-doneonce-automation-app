import { NextResponse } from "next/server";
import { allSteps, getRun, getSpec, getWorkflow, listBatchItems, listReviews } from "@/lib/store";
import { isRunActive } from "@/lib/runtime/runner";
import { jsonError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const run = await getRun(id);
  if (!run) return jsonError("Run not found", 404);
  const spec = await getSpec(run.workflowId, run.workflowVersion);
  const wf = await getWorkflow(run.workflowId);
  const steps = await allSteps(id);
  const items = run.mode === "batch" ? await listBatchItems(id) : [];
  const reviews = await listReviews(id);

  const active = isRunActive(id);
  const interrupted = run.status === "running" && !active;

  return NextResponse.json({
    run,
    workflow: wf ? { id: wf.id, name: wf.name, currentVersion: wf.currentVersion } : null,
    spec,
    steps,
    items,
    reviews,
    execution: { active, interrupted, mode: run.mode },
  });
}
