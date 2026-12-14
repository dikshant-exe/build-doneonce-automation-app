"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Btn } from "@/components/ui";
import { call } from "@/lib/client";

/** Shown once, and again when the terms change. */
export default function Agree() {
  const pathname = usePathname();
  const [needed, setNeeded] = useState(false);
  const [ticked, setTicked] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    call<{ accepted: boolean }>("/api/accept").then((d) => setNeeded(!d.accepted)).catch(() => undefined);
  }, []);

  // The terms must stay readable, and the sample portal is what workflows practise on.
  if (!needed || pathname === "/legal" || pathname.startsWith("/portal")) return null;

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="agree-title" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md space-y-4 rounded-lg bg-[var(--card,#fff)] p-6 text-sm shadow-xl">
        <h2 id="agree-title" className="text-lg font-semibold">Before you start</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Only automate websites and accounts you are allowed to. Some websites forbid it.</li>
          <li>Email only people who expect to hear from you.</li>
          <li>DoneOnce comes with no warranty. You check and approve what it does.</li>
          <li>Your data stays on your computer.</li>
        </ul>
        <label className="flex items-start gap-2">
          <input type="checkbox" className="mt-1" checked={ticked} onChange={(e) => setTicked(e.target.checked)} />
          <span>
            I have read and agree to the <a className="underline" href="/legal">terms and privacy notice</a>.
          </span>
        </label>
        {error && <p role="alert" className="text-red-800">{error}</p>}
        <Btn
          disabled={!ticked}
          onClick={() => void call("/api/accept", {}).then(() => setNeeded(false)).catch((e) => setError((e as Error).message))}
        >
          Agree and continue
        </Btn>
      </div>
    </div>
  );
}
