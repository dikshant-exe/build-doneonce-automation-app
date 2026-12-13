import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md py-24 text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-2 text-2xl font-black">Page not found</h1>
      <p className="mt-2 text-sm text-[var(--ink-soft)]">The page may have moved, or the workflow or run no longer exists.</p>
      <Link href="/" className="mt-5 inline-block text-sm font-semibold text-[var(--accent)] underline">Back to Home</Link>
    </main>
  );
}
