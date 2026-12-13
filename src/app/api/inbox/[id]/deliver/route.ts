import { NextResponse } from "next/server";
import { decideReview, getReview, hashContent, listBatchItems, markMessageSent, patchBatchItem, patchRun, getRun, listReviews } from "@/lib/store";
import { jsonError, messageOf } from "@/lib/api";

export const dynamic = "force-dynamic";

/**
 * Deliver an approved draft — into the SIMULATED mailbox only.
 * Refuses if the approval no longer matches the current content.
 */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const review = await getReview(id);
  if (!review) return jsonError("Review item not found", 404);

  const p = review.payload as { mailboxId?: string; to?: string; subject?: string; body?: string };
  const currentHash = hashContent({
    to: review.recipient ?? null,
    subject: p.subject ?? null,
    body: p.body ?? null,
    attachments: (review.payload.attachments as unknown[]) ?? null,
  });

  if (review.status !== "approved" || review.approvedHash !== currentHash) {
    return jsonError(
      "This draft is not approved for its current content. Review it again before delivery.",
      409,
      { status: review.status, approvalValid: false },
    );
  }

  try {
    if (p.mailboxId) await markMessageSent(p.mailboxId, { subject: p.subject, body: p.body });
    await decideReview(id, "approve"); // refresh decidedAt, hash unchanged

    const siblings = await listReviews(review.runId);
    const stillPending = siblings.some(
      (s) => s.batchItemId === review.batchItemId && (s.status === "pending" || s.status === "invalidated"),
    );
    if (!stillPending && review.batchItemId) {
      await patchBatchItem(review.batchItemId, { status: "completed" });
    }
    if (!stillPending) {
      const run = await getRun(review.runId);
      if (run) {
        const all = await listReviews(review.runId);
        const anyPending = all.some((s) => s.status === "pending" || s.status === "invalidated");
        if (!anyPending) await patchRun(run.id, { status: run.mode === "batch" ? "completed" : "completed", finishedAt: new Date() });
      }
    }
    return NextResponse.json({ ok: true, simulation: true, deliveredTo: p.to });
  } catch (err) {
    return jsonError(messageOf(err), 500);
  }
}

