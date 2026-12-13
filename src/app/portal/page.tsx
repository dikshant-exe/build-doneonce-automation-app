import Link from "next/link";
import { PORTAL_CLIENTS } from "@/lib/portal/data";

export default function PortalHome() {
  return (
    <div>
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stone-500">Accounts</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Active clients</h1>
        </div>
        <p className="max-w-sm text-right text-xs text-stone-500">
          Every record on this portal is synthetic and generated locally. It exists so a workflow can be demonstrated end to end without touching a real service.
        </p>
      </div>

      <ul className="divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white">
        {PORTAL_CLIENTS.map((c) => (
          <li key={c.id}>
            <Link
              href={`/portal/clients/${c.id}`}
              className="flex items-center justify-between gap-4 px-4 py-4 transition hover:bg-stone-50"
            >
              <div>
                <p className="font-semibold text-stone-900">{c.name}</p>
                <p className="text-sm text-stone-500">
                  {c.contact} · {c.contactEmail}
                </p>
              </div>
              <div className="text-right text-sm">
                <p className="tnum font-medium text-stone-800">
                  {c.invoices.length} invoice{c.invoices.length > 1 ? "s" : ""}
                </p>
                <p className="text-xs text-stone-500">{c.projects.length} project(s)</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
