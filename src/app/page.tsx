import Link from "next/link";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { runs as runsTable, workflows as workflowsTable } from "@/db/schema";
import { getSpec, listReviewsNeedingAction } from "@/lib/store";
import { reconcileInterruptedRuns } from "@/lib/runtime/runner";
import { Panel, PanelHead, StatusChip, Empty, Btn } from "@/components/ui";

export const dynamic = "force-dynamic";

const RUN_TONE: Record<string, string> = {
  completed: "Completed",
  "awaiting-review": "Awaiting review",
  "needs-attention": "Needs attention",
  failed: "Failed",
  paused: "Paused",
  running: "Running",
  queued: "Queued",
  cancelled: "Cancelled",
  interrupted: "Interrupted",
  "preflight-blocked": "Preflight blocked",
};

export default async function HomePage() {
  await reconcileInterruptedRuns();

  const workflows = await db.select().from(workflowsTable).orderBy(desc(workflowsTable.updatedAt));
  const recentRuns = await db.select().from(runsTable).orderBy(desc(runsTable.createdAt)).limit(8);
  const reviews = await listReviewsNeedingAction();

  const lastRunByWorkflow = new Map<string, (typeof recentRuns)[number]>();
  for (const r of recentRuns) {
    if (!lastRunByWorkflow.has(r.workflowId)) lastRunByWorkflow.set(r.workflowId, r);
  }

  const attention = [
    ...reviews.slice(0, 4).map((r) => ({
      kind: "review" as const,
      id: r.id,
      title: r.title,
      status: r.status,
      href: `/inbox?item=${r.id}`,
    })),
    ...recentRuns
      .filter((r) => ["failed", "needs-attention", "interrupted", "preflight-blocked"].includes(r.status))
      .slice(0, 4)
      .map((r) => ({
        kind: "run" as const,
        id: r.id,
        title: r.error?.message ?? `Run ${r.id.slice(0, 8)}`,
        status: r.status,
        href: `/runs/${r.id}`,
      })),
  ];

  return (
    <main className="space-y-8 pt-8">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--bg-raised)] px-7 py-9">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-[var(--accent-soft)] blur-2xl" />
        <div className="relative max-w-3xl">
          <p className="eyebrow">Local-first · no cloud · no provider credentials</p>
          <h1 className="mt-3 text-[clamp(2rem,4.4vw,3.4rem)] font-black leading-[1.03] tracking-[-0.02em]">
            Do it once. Teach it once.
            <br />
            <span className="text-[var(--accent)]">Run it again.</span>
          </h1>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[var(--ink-soft)]">
            Demonstrate a repetitive browser task. DoneOnce turns the demonstration into an editable workflow, identifies the inputs that can
            change, and runs it again over your data — with every prepared result shown for review before anything leaves the app.
          </p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <Btn href="/teach" variant="primary">Teach a task</Btn>
            <Btn href="/library" variant="ghost">Open workflow library</Btn>
            <Btn href="/portal" variant="ghost">Open sample portal</Btn>
          </div>
        </div>
      </section>

      {workflows.length === 0 && (
        <Panel>
          <PanelHead title="Your first demonstration" note="The flagship local demo runs entirely on this machine." />
          <div className="p-5">
            <ol className="grid gap-4 md:grid-cols-4">
              {[
                { n: "1", t: "Start a teaching session", d: "DoneOnce begins recording supported browser actions only.", href: "/teach" },
                { n: "2", t: "Prepare one invoice email", d: "In the sample portal: recipient, subject, message, attachment.", href: "/portal" },
                { n: "3", t: "Review the compiled workflow", d: "Observed steps stay separate from inferred parameters.", href: "/teach" },
                { n: "4", t: "Import a client CSV and run", d: "Every draft is presented in the review inbox.", href: "/runs/new" },
              ].map((s) => (
                <li key={s.n} className="rounded-lg border border-[var(--line)] bg-white p-4">
                  <span className="text-xs font-black text-[var(--accent)]">STEP {s.n}</span>
                  <p className="mt-1 text-sm font-bold">{s.t}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ink-soft)]">{s.d}</p>
                  <Link href={s.href} className="mt-2 inline-block text-xs font-semibold text-[var(--accent)] underline-offset-2 hover:underline">
                    Open →
                  </Link>
                </li>
              ))}
            </ol>
            <div className="mt-5 rounded-lg border border-[var(--line)] bg-amber-50/60 px-4 py-3 text-xs text-amber-950">
              <strong className="font-bold">Simulation mode:</strong> the portal, mailbox and invoice PDFs are synthetic and local. Nothing is
              sent anywhere. A sample CSV with deliberate failures ships with the demo.
            </div>
          </div>
        </Panel>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel className="lg:col-span-2">
          <PanelHead
            title="Saved workflows"
            note={workflows.length ? `${workflows.length} workflow(s) · versioned` : undefined}
            right={<Btn href="/library" variant="quiet">Library</Btn>}
          />
          <div className="p-5">
            {workflows.length === 0 ? (
              <Empty
                title="No workflows yet"
                body="Teach a task and your first workflow appears here with its last-run status."
                action={<Btn href="/teach">Teach a task</Btn>}
              />
            ) : (
              <ul className="divide-y divide-[var(--line)]">
                {workflows.map((w) => {
                  const last = lastRunByWorkflow.get(w.id);
                  return (
                    <li key={w.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                      <div className="min-w-0">
                        <Link href={`/workflows/${w.id}`} className="block truncate text-sm font-bold hover:text-[var(--accent)]">
                          {w.name}
                        </Link>
                        <p className="truncate text-xs text-[var(--ink-soft)]">
                          v{w.currentVersion} · {w.description || "No description"}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        {last ? (
                          <Link href={`/runs/${last.id}`} className="flex items-center gap-2 text-xs text-[var(--ink-soft)] hover:text-[var(--ink)]">
                            <span>{new Date(last.createdAt).toLocaleDateString()}</span>
                            <StatusChip status={last.status} />
                          </Link>
                        ) : (
                          <span className="text-xs text-[var(--ink-soft)]">Never run</span>
                        )}
                        <Btn href={`/runs/new?workflowId=${w.id}`} variant="ghost">Run</Btn>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Panel>

        <Panel>
          <PanelHead title="Needs attention" note={attention.length ? undefined : "Nothing waiting on you"} />
          <div className="p-5">
            {attention.length === 0 ? (
              <p className="text-sm text-[var(--ink-soft)]">No pending reviews, failed runs or blocked items.</p>
            ) : (
              <ul className="space-y-3">
                {attention.map((a) => (
                  <li key={`${a.kind}-${a.id}`}>
                    <Link href={a.href} className="block rounded-lg border border-[var(--line)] bg-white px-3.5 py-3 hover:border-[var(--accent)]">
                      <div className="flex items-center justify-between gap-2">
                        <StatusChip status={a.status} />
                        <span className="text-[10px] font-bold uppercase tracking-wide text-[var(--ink-soft)]">{a.kind}</span>
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-xs text-[var(--ink)]">{a.title}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Panel>
      </div>

      <Panel>
        <PanelHead title="Recent runs" note="Status, mode and outcome — no invented progress numbers" />
        <div className="p-5">
          {recentRuns.length === 0 ? (
            <Empty title="No runs yet" body="Run a workflow against a single record or a CSV batch to see its timeline here." action={<Btn href="/runs/new">Set up a run</Btn>} />
          ) : (
            <ul className="divide-y divide-[var(--line)]">
              {recentRuns.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <Link href={`/runs/${r.id}`} className="text-sm font-semibold hover:text-[var(--accent)]">
                      {r.mode === "batch" ? `Batch · ${r.csvName ?? "import.csv"}` : "Single run"}
                      <span className="ml-2 text-xs font-normal text-[var(--ink-soft)]">v{r.workflowVersion}</span>
                    </Link>
                    <p className="text-xs text-[var(--ink-soft)]">
                      {new Date(r.createdAt).toLocaleString()} · {r.source === "mcp" ? "prepared via MCP" : "app"}
                      {r.error ? ` · ${r.error.message}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusChip status={r.status} />
                    <span className="text-xs text-[var(--ink-soft)]">{RUN_TONE[r.status] ?? r.status}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Panel>
    </main>
  );
}
