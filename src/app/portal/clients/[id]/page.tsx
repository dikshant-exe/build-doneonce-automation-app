import Link from "next/link";
import { notFound } from "next/navigation";
import { findClient } from "@/lib/portal/data";

export default async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const client = findClient(id);
  if (!client) notFound();

  return (
    <div className="space-y-8">
      <div>
        <Link href="/portal" className="text-sm text-stone-500 hover:text-stone-800">← All clients</Link>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">{client.name}</h1>
        <p className="mt-1 text-sm text-stone-600">
          {client.contact} · {client.contactEmail} · {client.address}
        </p>
      </div>

      <section>
        <h2 className="eyebrow mb-2">Projects</h2>
        <ul className="divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white">
          {client.projects.map((p) => (
            <li key={p.id} className="flex items-center justify-between px-4 py-3 text-sm">
              <span className="font-medium">{p.name}</span>
              <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs uppercase tracking-wide text-stone-600">{p.status}</span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="eyebrow mb-2">Invoices</h2>
        <ul className="divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white">
          {client.invoices.map((inv) => (
            <li key={inv.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-4">
              <div>
                <p className="font-semibold tnum">{inv.number}</p>
                <p className="text-sm text-stone-500">
                  Issued {inv.issued} · due {inv.due} · {inv.currency} {inv.amount.toFixed(2)}
                </p>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Link href={`/portal/invoices/${inv.id}`} className="text-stone-600 underline-offset-2 hover:underline">
                  View invoice
                </Link>
                <Link
                  href={`/portal/clients/${client.id}/compose/${inv.id}`}
                  className="rounded-md bg-stone-900 px-3 py-1.5 font-semibold text-white hover:bg-stone-700"
                >
                  Prepare invoice email
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
