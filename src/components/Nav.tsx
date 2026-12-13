"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/teach", label: "Teach a task" },
  { href: "/library", label: "Workflows" },
  { href: "/runs/new", label: "Run" },
  { href: "/inbox", label: "To review" },
  { href: "/email", label: "Email" },
  { href: "/settings", label: "Settings" },
];
const SAMPLE = [
  { href: "/portal", label: "Sample portal" },
  { href: "/mailbox", label: "Sample mailbox" },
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

  const link = (l: { href: string; label: string }) => {
    const active = pathname === l.href || (l.href !== "/" && pathname.startsWith(l.href));
    return (
      <Link
        key={l.href}
        href={l.href}
        aria-current={active ? "page" : undefined}
        className={`rounded-md px-2.5 py-1.5 ${active ? "bg-[var(--line)] font-medium" : "text-[var(--ink-soft)] hover:bg-[var(--line)]/60"}`}
      >
        {l.label}
        {l.href === "/inbox" && pending > 0 && (
          <span className="tnum ml-1.5 rounded bg-[var(--accent)] px-1.5 text-[11px] text-white">{pending}</span>
        )}
      </Link>
    );
  };

  return (
    <header className="border-b border-[var(--line)] md:sticky md:top-0 md:h-screen md:w-52 md:shrink-0 md:border-b-0 md:border-r">
      <div className="flex flex-wrap items-center gap-2 p-3 md:h-full md:flex-col md:items-stretch">
        <Link href="/" className="px-2.5 py-1 text-base font-semibold">DoneOnce</Link>
        <nav aria-label="Main" className="flex flex-wrap gap-1 text-sm md:flex-col">{LINKS.map(link)}</nav>
        <nav aria-label="Practice" className="flex flex-wrap gap-1 text-sm md:mt-auto md:flex-col">
          <span className="hidden px-2.5 text-xs text-[var(--ink-soft)] md:block">Practice with fake data</span>
          {SAMPLE.map(link)}
        </nav>
      </div>
    </header>
  );
}
