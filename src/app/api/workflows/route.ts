import { NextResponse } from "next/server";
import { listWorkflows, createWorkflowFromSpec, getSpec, getWorkflow } from "@/lib/store";
import { jsonError, messageOf, readJson } from "@/lib/api";
import { hardenImported } from "@/lib/workflow/imported";
import { validateSpec, workflowPackageSchema, stripSecrets, findSecrets } from "@/lib/workflow/schema";

export const dynamic = "force-dynamic";

export async function GET() {
  const rows = await listWorkflows();
  const enriched = await Promise.all(
    rows.map(async (w) => {
      const spec = await getSpec(w.id);
      return {
        id: w.id,
        name: w.name,
        description: w.description,
        currentVersion: w.currentVersion,
        updatedAt: w.updatedAt,
        stepCount: spec?.steps.length ?? 0,
        inputCount: spec?.inputs.length ?? 0,
        allowedOrigins: spec?.allowedOrigins ?? [],
      };
    }),
  );
  return NextResponse.json({ workflows: enriched });
}

/** Import a portable workflow package (secrets are stripped and reported). */
export async function POST(req: Request) {
  let raw: unknown;
  try {
    raw = await readJson(req);
  } catch {
    return jsonError("Invalid JSON body");
  }

  const ownPort = new URL(`http://${req.headers.get("host")}`).port;
  const candidate = raw && typeof raw === "object" && "workflows" in (raw as Record<string, unknown>) ? raw : { workflows: [raw] };
  const pkg = workflowPackageSchema.safeParse(candidate);
  if (!pkg.success) {
    // Allow importing a bare spec too.
    const spec = validateSpec(raw);
    if (!spec.ok) return jsonError(`Package is not valid: ${spec.errors.slice(0, 5).join("; ")}`, 422);
    const safe = hardenImported(stripSecrets(spec.spec), ownPort);
    if ("error" in safe) return jsonError(safe.error, 422);
    const wf = await createWorkflowFromSpec(safe.spec, { note: "Imported package" });
    return NextResponse.json({ workflowId: wf.id, strippedSecretKeys: findSecrets(spec.spec) });
  }
  if (pkg.data.workflows.length > 50) return jsonError("That package holds too many workflows.", 422);
  // Check them all first, so a bad one imports nothing.
  const checked = pkg.data.workflows.map((spec) => hardenImported(stripSecrets(spec), ownPort));
  const imported: string[] = [];
  for (const safe of checked) if ("error" in safe) return jsonError(safe.error, 422);
  for (const safe of checked) {
    if ("error" in safe) continue;
    const wf = await createWorkflowFromSpec(safe.spec, { note: "Imported package" });
    imported.push(wf.id);
  }
  return NextResponse.json({ workflowIds: imported, strippedSecretKeys: findSecrets(pkg.data.workflows) });
}
