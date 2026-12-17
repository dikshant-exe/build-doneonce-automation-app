import { NextResponse } from "next/server";
import { isRunActive } from "@/lib/runtime/runner";
import { deleteWorkflow, runIdsFor, getSpec, getWorkflow, listVersions, saveSpecVersion } from "@/lib/store";
import { jsonError, messageOf, readJson } from "@/lib/api";
import { validateSpec, findSecrets } from "@/lib/workflow/schema";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const wf = await getWorkflow(id);
  if (!wf) return jsonError("Workflow not found", 404);
  const spec = await getSpec(id);
  const versions = await listVersions(id);
  return NextResponse.json({
    workflow: { id: wf.id, name: wf.name, description: wf.description, currentVersion: wf.currentVersion, updatedAt: wf.updatedAt },
    spec,
    versions: versions.map((v) => ({ version: v.version, note: v.note, createdAt: v.createdAt })),
  });
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!(await getWorkflow(id))) return jsonError("Workflow not found", 404);
  if ((await runIdsFor(id)).some(isRunActive)) return jsonError("This workflow is running. Cancel the run first.", 409);
  await deleteWorkflow(id);
  return NextResponse.json({ ok: true });
}

/** Save edits as a new version (rename, reorder, configure, exclude, resolve ambiguity). */
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const wf = await getWorkflow(id);
  if (!wf) return jsonError("Workflow not found", 404);

  let body: { spec?: unknown; note?: string };
  try {
    body = await readJson(req);
  } catch {
    return jsonError("Invalid JSON body");
  }
  const parsed = validateSpec(body.spec);
  if (!parsed.ok) return jsonError(`Workflow is invalid: ${parsed.errors.slice(0, 6).join("; ")}`, 422);
  const badSite = parsed.spec.allowedOrigins.find((o) => {
    try {
      const u = new URL(o);
      return u.protocol !== "http:" && u.protocol !== "https:";
    } catch {
      return true;
    }
  });
  if (badSite) return jsonError(`"${badSite.slice(0, 80)}" is not a website address that starts with http:// or https://.`, 422);
  const secrets = findSecrets(parsed.spec);
  if (secrets.length) {
    return jsonError(`Refusing to save: secret-looking fields present (${secrets.slice(0, 5).join(", ")}).`, 422);
  }
  try {
    const next = await saveSpecVersion(id, parsed.spec, body.note?.trim() || "Edited in workflow studio");
    return NextResponse.json({ spec: next, version: next.version });
  } catch (err) {
    return jsonError(messageOf(err), 500);
  }
}
