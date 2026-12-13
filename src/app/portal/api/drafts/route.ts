import { NextResponse } from "next/server";
import { createDraftMessage } from "@/lib/store";
import { ATTACHMENT_INDEX, findInvoice } from "@/lib/portal/data";

export const dynamic = "force-dynamic";

/**
 * Local portal endpoint that creates a draft in the simulated mailbox.
 * `x-simulate: ambiguous` persists the draft and then fails to acknowledge it,
 * which is how the demo exercises uncertain-outcome handling.
 */
export async function POST(req: Request) {
  let body: {
    to?: string;
    subject?: string;
    message?: string;
    attachmentId?: string;
    invoiceNumber?: string;
    clientId?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const to = (body.to ?? "").trim();
  const subject = (body.subject ?? "").trim();
  const message = (body.message ?? "").trim();
  if (!to || !subject || !message) {
    return NextResponse.json({ error: "Recipient, subject and message are all required." }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    return NextResponse.json({ error: `"${to}" is not a valid email address.` }, { status: 400 });
  }

  const attachmentId = (body.attachmentId ?? "").trim();
  const match = ATTACHMENT_INDEX.filter((a) => a.id === attachmentId);
  if (!match.length) {
    return NextResponse.json({ error: `No attachment with identifier "${attachmentId}".` }, { status: 400 });
  }
  if (match.length > 1) {
    return NextResponse.json({ error: `Attachment identifier "${attachmentId}" is ambiguous.` }, { status: 409 });
  }
  const invoice = body.invoiceNumber ? findInvoice(body.invoiceNumber) : null;

  const messageRow = await createDraftMessage({
    to,
    subject,
    body: message,
    attachments: [{ id: match[0].id, label: match[0].file }],
  });

  if (req.headers.get("x-simulate") === "ambiguous") {
    // The write landed; the acknowledgement did not. Exactly the case where a
    // blind retry would create a duplicate.
    return NextResponse.json(
      { error: "The mailbox did not acknowledge this write (simulated ambiguity).", persisted: true, id: messageRow.id },
      { status: 500 },
    );
  }

  return NextResponse.json({
    ok: true,
    id: messageRow.id,
    invoice: invoice?.invoice.number ?? null,
    simulation: true,
  });
}
