import Link from "next/link";
import { notFound } from "next/navigation";
import { findInvoice } from "@/lib/portal/data";

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const found = findInvoice(id);
  if (!found) notFound();
  const { client, invoice } = found;
  const total = invoice.lineItems.reduce((s, l) => s + l.qty * l.rate, 0);

  return (
    <div className="mx-auto max-w-3xl">
      <Link href={`/portal/clients/${client.id}`} className="text-sm text-stone-500 hover:text-stone-800">
        ← {client.name}
      </Link>
      <div className="mt-4 rounded-lg border border-stone-200 bg-white p-8 shadow-sm">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stone-500">Invoice</p>
            <h1 className="mt-1 text-3xl font-bold tnum">{invoice.number}</h1>
          </div>
          <div className="text-right text-sm text-stone-600">
            <p>Issued {invoice.issued}</p>
            <p>Due {invoice.due}</p>
          </div>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div>
            <p className="eyebrow">Billed to</p>
            <p className="mt-1 text-sm font-semibold">{client.name}</p>
            <p className="text-sm text-stone-600">{client.contact}</p>
            <p className="text-sm text-stone-600">{client.address}</p>
          </div>
          <div>
            <p className="eyebrow">Project</p>
            <p className="mt-1 text-sm">
              {client.projects.find((p) => p.id === invoice.projectId)?.name}
            </p>
          </div>
        </div>

        <table className="mt-6 w-full text-sm">
          <thead>
            <tr className="border-b border-stone-200 text-left text-xs uppercase tracking-wide text-stone-500">
              <th className="py-2 font-semibold">Description</th>
              <th className="py-2 text-right font-semibold">Qty</th>
              <th className="py-2 text-right font-semibold">Rate</th>
              <th className="py-2 text-right font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody>
            {invoice.lineItems.map((l, i) => (
              <tr key={i} className="border-b border-stone-100">
                <td className="py-2">{l.description}</td>
                <td className="py-2 text-right tnum">{l.qty}</td>
                <td className="py-2 text-right tnum">{l.rate.toFixed(2)}</td>
                <td className="py-2 text-right tnum">{(l.qty * l.rate).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={3} className="py-3 text-right font-semibold">Total ({invoice.currency})</td>
              <td className="py-3 text-right text-base font-bold tnum">{total.toFixed(2)}</td>
            </tr>
          </tfoot>
        </table>

        <div className="mt-6 flex items-center justify-between">
          <a
            href={`/portal/api/invoice/${invoice.id}/pdf`}
            className="rounded-md border border-stone-300 px-3 py-2 text-sm font-semibold hover:bg-stone-50"
            download={`${invoice.file}`}
          >
            Download {invoice.file}
          </a>
          <Link
            href={`/portal/clients/${client.id}/compose/${invoice.id}`}
            className="rounded-md bg-stone-900 px-3 py-2 text-sm font-semibold text-white hover:bg-stone-700"
          >
            Prepare invoice email
          </Link>
        </div>
      </div>
    </div>
  );
}
