import { NextResponse } from "next/server";
import { decideReview, getReview, listBatchItems, listReviews } from "@/lib/store";
import { jsonError, messageOf } from "@/lib/api";

export const dynamic = "force-dynamic";

/**
 * Approve / reject / edit. Approval binds to contentHash; editing recomputes
 * it, which invalidates any earlier approval.
 */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  let body: { action?: "approve" | "reject" | "edit"; payload?: Record<string, unknown> };
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body");
  }
  if (!["approve", "reject", "edit"].includes(body.action ?? "")) {
    return jsonError("action must be approve, reject or edit");
  }
  try {
    if (body.action === "edit" && !body.payload) return jsonError("payload is required when editing");
    const action = body.action as "approve" | "reject" | "edit";
    const updated = await decideReview(id, action, body.payload);

    // Any pending review for the same batch item becomes invalidated when the
    // content changes, because approval was bound to the previous content.
    if (body.action === "edit") {
      const siblings = await listReviews(updated.runId);
      for (const s of siblings) {
        if (s.id !== updated.id && s.batchItemId === updated.batchItemId && s.status === "approved" && s.approvedHash !== s.contentHash) {
          await decideReview(s.id, "edit", s.payload as Record<string, unknown>);
        }
      }
    }
    return NextResponse.json({ review: updated });
  } catch (err) {
    return jsonError(messageOf(err), 400);
  }
}

