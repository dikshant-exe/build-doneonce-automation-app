"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/teach", label: "Teach a task" },
  { href: "/library", label: "Workflow library" },
  { href: "/runs/new", label: "Run setup" },
  { href: "/inbox", label: "Review inbox" },
  { href: "/mailbox", label: "Mailbox" },
  { href: "/portal", label: "Portal" },
];

export default function Nav() {
  const pathname = usePathname();
  const [pending, setPending] = useState(0);

  useEffect(() => {
    let alive = true;
    const load = () =>
      fetch("/api/inbox")
        .then((r) => r.json())
        .then((d) => alive && setPending(d.pending ?? 0))
        .catch(() => undefined);
    load();
    const t = setInterval(load, 5000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [pathname]);

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[var(--bg)]/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3">
        <Link href="/" className="flex items-baseline gap-2">
          <span className="text-[15px] font-black tracking-tight">DoneOnce</span>
          <span className="hidden text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-soft)] sm:inline">
            local-first automation
          </span>
        </Link>
        <nav className="flex flex-1 flex-wrap items-center gap-1 text-sm">
          {LINKS.map((l) => {
            const active = pathname === l.href || (l.href !== "/" && pathname.startsWith(l.href));
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`rounded-md px-2.5 py-1.5 transition ${
                  active ? "bg-white font-semibold text-[var(--ink)] shadow-sm" : "text-[var(--ink-soft)] hover:bg-white/70 hover:text-[var(--ink)]"
                }`}
              >
                {l.label}
                {l.href === "/inbox" && pending > 0 && (
                  <span className="ml-1.5 rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[10px] font-bold text-white">{pending}</span>
                )}
              </Link>
            );
          })}
        </nav>
        <span className="rounded-full border border-amber-700/40 bg-amber-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-900">
          Simulation mode
        </span>
      </div>
    </header>
  );
}
