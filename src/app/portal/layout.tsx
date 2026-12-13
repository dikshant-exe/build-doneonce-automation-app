import type { ReactNode } from "react";
import Link from "next/link";
import RecorderBridge from "@/components/RecorderBridge";

export const metadata = {
  title: "Sample client portal (simulation)",
  description: "Local synthetic client portal used by the DoneOnce demonstration.",
};

export default function PortalLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#fbfaf7] text-stone-900">
      <RecorderBridge />
      <div className="border-b border-stone-300 bg-[#f1efe9] px-5 py-2 text-center text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-600">
        Local sample client portal · simulation · synthetic data · no real accounts
      </div>
      <header className="border-b border-stone-200 bg-white px-5 py-4">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          <Link href="/portal" className="text-lg font-bold tracking-tight text-stone-900">
            Harlow &amp; Reyes Studio <span className="text-stone-400">· client portal</span>
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            <Link href="/portal" className="text-stone-600 hover:text-stone-900">Clients</Link>
            <Link href="/mailbox" className="text-stone-600 hover:text-stone-900">Simulated mailbox</Link>
            <Link href="/" className="text-stone-600 hover:text-stone-900">DoneOnce</Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-8">{children}</main>
    </div>
  );
}
