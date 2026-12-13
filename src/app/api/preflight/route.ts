import { NextResponse } from "next/server";
import { getSpec } from "@/lib/store";
import { jsonError, messageOf, readJson } from "@/lib/api";
import { inferColumnType, parseCsv, preflight } from "@/lib/csv";
import { ATTACHMENT_INDEX } from "@/lib/portal/data";
import { applyMapping, duplicateKeyFor, suggestMapping, type MappingEntry } from "@/lib/preflight";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: { workflowId?: string; csv?: string; mapping?: Record<string, MappingEntry> };
  try {
    body = await readJson(req);
  } catch {
    return jsonError("Invalid JSON body");
  }
  if (typeof body.csv !== "string" || !body.csv) return jsonError("csv text is required");
  const spec = typeof body.workflowId === "string" ? await getSpec(body.workflowId) : null;
  if (!spec) return jsonError("workflowId is required", 404);

  try {
    const parsed = parseCsv(body.csv);
    const mapping = body.mapping ?? suggestMapping(parsed.headers, parsed.rows, spec.inputs.map((i) => ({ id: i.id, type: i.type })));
    const { rows, columnMapping } = applyMapping(parsed.rows, mapping);

    // Validate the CSV column referenced by each mapping entry exists.
    const mappingIssues = parsed.headers.length
      ? Object.entries(mapping).flatMap(([inputId, entry]) => {
          if (entry.kind === "column" && !parsed.headers.includes(entry.value)) {
            return [{
              rowIndex: -1, field: entry.value, code: "missing-column" as const,
              message: `Column "${entry.value}" (mapped to ${inputId}) is not in this CSV.`,
              hint: `Available columns: ${parsed.headers.join(", ")}.`,
            }];
          }
          return [];
        })
      : [];

    const result = preflight({
      rows,
      mapping: columnMapping,
      inputs: spec.inputs.map((i) => ({ id: i.id, label: i.label, type: i.type, required: i.required, pattern: i.pattern })),
      duplicateKey: duplicateKeyFor(parsed.headers),
      attachments: ATTACHMENT_INDEX,
    });

    const columnTypes = Object.fromEntries(parsed.headers.map((h) => [h, inferColumnType(parsed.rows.map((r) => r[h]))]));

    return NextResponse.json({
      headers: parsed.headers,
      columnTypes,
      rowCount: parsed.rows.length,
      parseErrors: parsed.errors,
      mapping,
      suggestedMapping: suggestMapping(parsed.headers, parsed.rows, spec.inputs.map((i) => ({ id: i.id, type: i.type }))),
      issues: [...parsed.errors.map((e) => ({ rowIndex: e.line - 1, field: "-", code: "parse" as const, message: e.message })), ...mappingIssues, ...result.issues],
      duplicates: result.duplicates,
      eligibleCount: result.eligible.length,
      eligible: result.eligible,
      ok: parsed.errors.length === 0 && result.eligible.length > 0,
    });
  } catch (err) {
    return jsonError(messageOf(err), 500);
  }
}

