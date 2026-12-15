import { NextResponse } from "next/server";
import { jsonError, readJson } from "@/lib/api";
import { getSchedule, scheduleSchema, setSchedule } from "@/lib/schedule";
import { getSpec } from "@/lib/store";
import { validateRunInput } from "@/lib/validate";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  return NextResponse.json({ schedule: getSchedule((await params).id) });
}

export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  const body = (await readJson(req).catch(() => null)) as { every?: unknown } | null;
  if (!body) return jsonError("Invalid JSON body");
  if (body.every === "off") {
    setSchedule(id, null);
    return NextResponse.json({ schedule: null });
  }
  const spec = await getSpec(id);
  if (!spec) return jsonError("Workflow not found", 404);
  if (!spec.provenance.reviewedAt) return jsonError("Review this workflow before repeating it.", 409);
  const parsed = scheduleSchema.safeParse(body);
  if (!parsed.success) return jsonError("Pick how often and a time.", 422);
  const issue = validateRunInput(spec, parsed.data.input)[0];
  if (issue) return jsonError(issue.message, 422);
  setSchedule(id, parsed.data);
  return NextResponse.json({ schedule: getSchedule(id) });
}
