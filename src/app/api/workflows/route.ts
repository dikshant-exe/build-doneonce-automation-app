import { NextResponse } from "next/server";
import { listWorkflows, createWorkflowFromSpec, getSpec, getWorkflow } from "@/lib/store";
import { jsonError, messageOf, readJson } from "@/lib/api";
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

  const candidate = raw && typeof raw === "object" && "workflows" in (raw as Record<string, unknown>) ? raw : { workflows: [raw] };
  const pkg = workflowPackageSchema.safeParse(candidate);
  if (!pkg.success) {
    // Allow importing a bare spec too.
    const spec = validateSpec(raw);
    if (!spec.ok) return jsonError(`Package is not valid: ${spec.errors.slice(0, 5).join("; ")}`, 422);
    const found = findSecrets(spec.spec);
    const clean = stripSecrets(spec.spec);
    delete clean.provenance.reviewedAt; // the importer must review it
    const wf = await createWorkflowFromSpec(clean, { note: "Imported package" });
    return NextResponse.json({ workflowId: wf.id, strippedSecretKeys: found });
  }
  const stripped = findSecrets(pkg.data.workflows);
  const imported: string[] = [];
  for (const spec of pkg.data.workflows) {
    const clean = stripSecrets(spec);
    delete clean.provenance.reviewedAt; // the importer must review it
    const wf = await createWorkflowFromSpec(clean, { note: "Imported package" });
    imported.push(wf.id);
  }
  return NextResponse.json({ workflowIds: imported, strippedSecretKeys: stripped });
}

