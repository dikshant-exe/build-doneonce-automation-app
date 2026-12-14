"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/teach", label: "Teach a task" },
  { href: "/library", label: "Workflows" },
  { href: "/runs/new", label: "Run" },
  { href: "/runs", label: "History" },
  { href: "/inbox", label: "To review" },
  { href: "/email", label: "Email" },
  { href: "/settings", label: "Settings" },
  { href: "/legal", label: "Terms and privacy" },
];
const SAMPLE = [
  { href: "/portal", label: "Sample portal" },
  { href: "/mailbox", label: "Sample mailbox" },
];

export default function Nav() {
  const pathname = usePathname();
  const [pending, setPending] = useState(0);
  const [offline, setOffline] = useState(false);
  const seen = useRef<number | null>(null);

  useEffect(() => {
    let alive = true;
    const load = () =>
      fetch("/api/inbox")
        .then((r) => {
          if (!r.ok) throw new Error();
          return r.json();
        })
        .then((d) => {
          if (!alive) return;
          const count: number = d.pending ?? 0;
          // Tell you when something new needs a yes, even if you're in another window.
          if (seen.current !== null && count > seen.current && document.hidden && window.Notification) {
            const note = () => new Notification("DoneOnce", { body: "Something is waiting for your approval." });
            if (Notification.permission === "granted") note();
            else if (Notification.permission === "default") void Notification.requestPermission().then((p) => p === "granted" && note());
          }
          seen.current = count;
          setPending(count);
          setOffline(false);
        })
        .catch(() => alive && setOffline(true));
    load();
    const t = setInterval(load, 5000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [pathname]);

  const link = (l: { href: string; label: string }) => {
    const active =
      pathname === l.href ||
      (l.href !== "/" && l.href !== "/runs" && pathname.startsWith(l.href)) ||
      (l.href === "/runs" && pathname.startsWith("/runs/") && pathname !== "/runs/new");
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
      {offline && (
        <p role="alert" className="fixed inset-x-0 bottom-0 z-50 bg-red-700 px-4 py-2 text-center text-sm text-white">
          Can’t reach DoneOnce. Check that it is still running; this page reconnects by itself.
        </p>
      )}
    </header>
  );
}
