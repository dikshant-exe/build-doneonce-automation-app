import { NextResponse } from "next/server";
import { buildPdf } from "@/lib/pdf";
import { findInvoice } from "@/lib/portal/data";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const found = findInvoice(id);
  if (!found) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  const { client, invoice } = found;
  const total = invoice.lineItems.reduce((s, l) => s + l.qty * l.rate, 0);

  const pdf = buildPdf([
    { text: "HARLOW & REYES STUDIO", size: 16, gap: 22 },
    { text: "Synthetic invoice generated locally for the DoneOnce demonstration", size: 9, gap: 26 },
    { text: `Invoice number: ${invoice.number}`, gap: 16 },
    { text: `Issued: ${invoice.issued}    Due: ${invoice.due}`, gap: 16 },
    { text: `Billed to: ${client.name} (${client.contact})`, gap: 16 },
    { text: `Address: ${client.address}`, gap: 16 },
    { text: `Contact: ${client.contactEmail}`, gap: 26 },
    { text: "Line items", size: 12, gap: 18 },
    ...invoice.lineItems.map((l) => ({
      text: `${l.description}  x${l.qty} @ ${l.rate.toFixed(2)} = ${(l.qty * l.rate).toFixed(2)}`,
      gap: 15,
    })),
    { text: `Total: ${invoice.currency} ${total.toFixed(2)}`, size: 13, gap: 26 },
    { text: "This document is synthetic. No real services, accounts or payments are involved.", size: 9, gap: 14 },
  ]);

  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="${invoice.file}"`,
      "cache-control": "no-store",
    },
  });
}
