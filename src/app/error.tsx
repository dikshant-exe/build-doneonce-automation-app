"use client";

import Link from "next/link";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main role="alert" className="mx-auto max-w-md py-24 text-center">
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p className="mt-2 text-sm text-[var(--ink-soft)]">Your saved workflows and run history are not affected.</p>
      {error.digest && <p className="mt-1 text-xs text-[var(--ink-soft)]">Reference: {error.digest}</p>}
      <div className="mt-5 flex justify-center gap-4 text-sm font-semibold text-[var(--accent)]">
        <button onClick={reset} className="underline">Try again</button>
        <Link href="/" className="underline">Back to Home</Link>
      </div>
    </main>
  );
}
