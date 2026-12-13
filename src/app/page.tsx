import Link from "next/link";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { runs as runsTable, workflows as workflowsTable } from "@/db/schema";
import { getSpec, listReviewsNeedingAction } from "@/lib/store";
import { reconcileInterruptedRuns } from "@/lib/runtime/runner";
import { Panel, PanelHead, StatusChip, Empty, Btn } from "@/components/ui";

export const dynamic = "force-dynamic";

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
    <main className="space-y-8 pt-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Home</h1>
          <p className="mt-1 text-sm text-[var(--ink-soft)]">Do a browser task once while DoneOnce watches, then repeat it for a whole list.</p>
        </div>
        <Btn href="/teach">Teach a task</Btn>
      </div>

      {workflows.length === 0 && (
        <Panel>
          <PanelHead title="Try it with the sample portal" note="Fake data, nothing leaves your computer" />
          <div className="p-5">
            <ol className="grid gap-4 md:grid-cols-4">
              {[
                { n: "1", t: "Start teaching", d: "Only your actions on the page are recorded.", href: "/teach" },
                { n: "2", t: "Prepare one invoice email", d: "In the sample portal: recipient, subject, message, attachment.", href: "/portal" },
                { n: "3", t: "Check the steps", d: "See what was recorded and what will change each time.", href: "/teach" },
                { n: "4", t: "Run it on a list", d: "Each result waits for your approval.", href: "/runs/new" },
              ].map((s) => (
                <li key={s.n} className="rounded-md border border-[var(--line)] bg-white p-4">
                  <span className="text-xs text-[var(--ink-soft)]">Step {s.n}</span>
                  <p className="mt-1 text-sm font-medium">{s.t}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ink-soft)]">{s.d}</p>
                  <Link href={s.href} className="mt-2 inline-block text-xs font-semibold text-[var(--accent)] underline-offset-2 hover:underline">
                    Open →
                  </Link>
                </li>
              ))}
            </ol>
            <div className="mt-5 rounded-md border border-[var(--line)] bg-amber-50/60 px-4 py-3 text-xs text-amber-950">
              The portal, mailbox and invoices are made up. Real sites and real email are used only when you choose them.
            </div>
          </div>
        </Panel>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel className="lg:col-span-2">
          <PanelHead
            title="Saved workflows"
            note={workflows.length ? `${workflows.length} workflow(s)` : undefined}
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
                        <Link href={`/workflows/${w.id}`} className="block truncate text-sm font-medium hover:text-[var(--accent)]">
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
                    <Link href={a.href} className="block rounded-md border border-[var(--line)] bg-white px-3.5 py-3 hover:border-[var(--accent)]">
                      <div className="flex items-center justify-between gap-2">
                        <StatusChip status={a.status} />
                        <span className="text-[10px] font-medium text-[var(--ink-soft)]">{a.kind}</span>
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
        <PanelHead title="Recent runs"  />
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
