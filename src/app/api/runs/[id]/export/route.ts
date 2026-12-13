import { NextResponse } from "next/server";
import { allSteps, getRun, listBatchItems, listReviews } from "@/lib/store";
import { toCsv } from "@/lib/csv";
import { jsonError } from "@/lib/api";

export const dynamic = "force-dynamic";

/** Export batch results as CSV (recipient, subject, status, error, draft id). */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const run = await getRun(id);
  if (!run) return jsonError("Run not found", 404);
  const items = await listBatchItems(id);
  const reviews = await listReviews(id);

  const headers = ["row", "row_key", "status", "recipient", "subject", "draft_id", "error", "approved"];
  const rows = items.map((item) => {
    const review = reviews.find((r) => r.batchItemId === item.id);
    const output = (item.output ?? {}) as Record<string, unknown>;
    return [
      item.rowIndex + 2,
      item.rowKey ?? "",
      item.status,
      String(output.to ?? review?.recipient ?? ""),
      String(output.subject ?? review?.payload?.subject ?? ""),
      String(output.mailboxId ?? ""),
      item.error?.message ?? "",
      review ? review.status : "",
    ];
  });

  const csv = toCsv(headers, rows);
  return new NextResponse(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="doneonce-run-${id.slice(0, 8)}.csv"`,
    },
  });
}

