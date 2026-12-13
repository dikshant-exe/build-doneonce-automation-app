import { NextResponse } from "next/server";
import { draftEmail, explainWorkflow } from "@/lib/ai";
import { getSpec } from "@/lib/store";
import { jsonError, messageOf, readJson } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = await readJson(req).catch(() => null);
  if (!body) return jsonError("Invalid JSON body");
  try {
    if (body.action === "email") {
      if (!String(body.goal ?? "").trim()) return jsonError("Say what the email is for.");
      const columns = Array.isArray(body.columns) ? body.columns.map(String).slice(0, 50) : [];
      return NextResponse.json(await draftEmail(String(body.goal), columns));
    }
    if (body.action === "explain") {
      const spec = await getSpec(String(body.workflowId));
      if (!spec) return jsonError("Workflow not found", 404);
      return NextResponse.json(
        await explainWorkflow(
          spec.steps.filter((s) => !s.excluded).map((s) => ({ kind: s.kind, label: s.label })),
          spec.inputs.map((i) => i.label),
        ),
      );
    }
    return jsonError("Unknown action");
  } catch (err) {
    return jsonError(messageOf(err));
  }
}
