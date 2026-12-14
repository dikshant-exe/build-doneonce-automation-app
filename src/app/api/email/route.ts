import { NextResponse } from "next/server";
import { addDrafts, approve, clearSent, compose, stopSending, editDraft, listOutbox, removeDraft, sendApproved } from "@/lib/email/outbox";
import { jsonError, messageOf, readJson } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ messages: await listOutbox() });
}

export async function POST(req: Request) {
  const body = await readJson(req).catch(() => null);
  if (!body) return jsonError("Invalid JSON body");
  try {
    if (body.action === "compose") {
      const { messages, blocked } = compose({
        csv: String(body.csv ?? ""),
        toColumn: String(body.toColumn ?? ""),
        subject: String(body.subject ?? ""),
        body: String(body.body ?? ""),
        attachmentColumn: body.attachmentColumn ? String(body.attachmentColumn) : undefined,
        optOut: body.optOut === true,
      });
      const added = await addDrafts(messages);
      return NextResponse.json({ added, already: messages.length - added, blocked });
    }
    if (body.action === "edit") await editDraft(String(body.id), { to: String(body.to).trim(), subject: String(body.subject), body: String(body.body) });
    else if (body.action === "approve") await approve(Array.isArray(body.items) ? body.items : []);
    else if (body.action === "remove") await removeDraft(String(body.id));
    else if (body.action === "send") return NextResponse.json(await sendApproved());
    else if (body.action === "stop") stopSending();
    else if (body.action === "clear-sent") await clearSent();
    else return jsonError("Unknown action");
    return NextResponse.json({ messages: await listOutbox() });
  } catch (err) {
    return jsonError(messageOf(err));
  }
}
