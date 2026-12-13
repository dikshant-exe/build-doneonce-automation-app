"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { call } from "@/lib/client";
import { Panel, PanelHead, StatusChip, Btn, inputCls } from "@/components/ui";

interface Review {
  id: string;
  runId: string;
  batchItemId: string | null;
  kind: string;
  title: string;
  recipient: string | null;
  payload: {
    to?: string;
    subject?: string;
    body?: string;
    attachments?: { id: string; label: string }[];
    mailboxId?: string;
    uncertain?: boolean;
    simulation?: boolean;
  };
  contentHash: string;
  approvedHash: string | null;
  status: string;
  workflowName: string;
  createdAt: string;
}

function Inbox() {
  const params = useSearchParams();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(params.get("item"));
  const [draft, setDraft] = useState<{ subject: string; body: string } | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/inbox").catch(() => null);
    const data = await res?.json().catch(() => null);
    if (res?.ok && data) {
      setReviews(data.reviews ?? []);
      setSelectedId((cur) => cur ?? data.reviews?.[0]?.id ?? null);
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(load, 0);
    const t = setInterval(load, 3000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [load]);

  const selected = reviews.find((r) => r.id === selectedId) ?? null;

  useEffect(() => {
    // Reset the editor only when a different item or new content is shown.
    const t = setTimeout(() => {
      if (selected) setDraft({ subject: selected.payload.subject ?? "", body: selected.payload.body ?? "" });
      setMessage("");
      setError("");
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id, selected?.contentHash]);

  const decide = async (action: "approve" | "reject" | "edit", payload?: { subject: string; body: string }) => {
    if (!selected) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/inbox/${selected.id}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action, payload }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Action failed");
      setMessage(
        action === "approve"
          ? "Approved. This approval is bound to the exact recipient, subject, body and attachments you reviewed."
          : action === "reject"
            ? "Rejected. The draft stays in the simulated mailbox as a draft and will not be delivered."
            : "Edited. Any previous approval is now invalid — review the new content before approving.",
      );
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const deliver = async () => {
    if (!selected) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/inbox/${selected.id}/deliver`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Delivery failed");
      setMessage(`Delivered into the simulated mailbox for ${data.deliveredTo}. No real email was sent.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const sendReal = async () => {
    if (!selected || !window.confirm(`Send a real email to ${selected.recipient} now?`)) return;
    setBusy(true);
    setError("");
    try {
      await call(`/api/inbox/${selected.id}/send`, {});
      setMessage(`Sent to ${selected.recipient}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const pending = reviews.filter((r) => r.status === "pending" || r.status === "invalidated");
  const others = reviews.filter((r) => !pending.includes(r));
  const approvalValid = !!selected && selected.status === "approved" && selected.approvedHash === selected.contentHash;
  const edited = !!selected && !!draft && (draft.subject !== (selected.payload.subject ?? "") || draft.body !== (selected.payload.body ?? ""));

  return (
    <main className="space-y-6 pt-6">
      <div>
        <h1 className="text-2xl font-semibold">To review</h1>
        <p className="mt-1 text-sm text-[var(--ink-soft)]">Nothing is sent or saved until you approve it. If you change something, approve it again.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <Panel>
          <PanelHead title={`Waiting for you (${pending.length})`} note={pending.length === 0 ? "Inbox clear" : undefined} />
          <ul className="divide-y divide-[var(--line)]">
            {pending.length === 0 && <li className="px-5 py-6 text-sm text-[var(--ink-soft)]">Nothing waiting for review.</li>}
            {pending.map((r) => (
              <li key={r.id}>
                <button
                  onClick={() => setSelectedId(r.id)}
                  className={`w-full px-5 py-3.5 text-left transition ${selectedId === r.id ? "bg-[var(--accent-soft)]" : "hover:bg-stone-50"}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <StatusChip status={r.status} />
                    <span className="text-[10px] text-[var(--ink-soft)]">{r.kind}</span>
                  </div>
                  <p className="mt-1.5 truncate text-sm font-medium">{r.title}</p>
                  <p className="truncate text-xs text-[var(--ink-soft)]">{r.payload.subject}</p>
                </button>
              </li>
            ))}
          </ul>
          {others.length > 0 && (
            <>
              <div className="border-t border-[var(--line)] px-5 py-2 text-[11px] font-medium text-[var(--ink-soft)]">
                Decided
              </div>
              <ul className="max-h-64 divide-y divide-[var(--line)] overflow-y-auto">
                {others.map((r) => (
                  <li key={r.id}>
                    <button
                      onClick={() => setSelectedId(r.id)}
                      className={`flex w-full items-center justify-between gap-2 px-5 py-2.5 text-left ${selectedId === r.id ? "bg-[var(--accent-soft)]" : "hover:bg-stone-50"}`}
                    >
                      <span className="truncate text-xs">{r.title}</span>
                      <StatusChip status={r.status} />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Panel>

        <Panel>
          {selected ? (
            <>
              <PanelHead
                title={selected.title}
                note={`from ${selected.workflowName} · ${new Date(selected.createdAt).toLocaleString()}`}
                right={<StatusChip status={approvalValid ? "approved" : selected.status} />}
              />
              <div className="space-y-4 p-5">
                {selected.payload.uncertain && (
                  <div className="rounded-md border border-orange-400 bg-orange-50 px-4 py-3 text-xs text-orange-950">
                    <strong>Uncertain outcome:</strong> the page did not confirm this action, but a matching draft exists. Nothing was retried.
                    Approve to keep it, reject to discard it.
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-md border border-[var(--line)] bg-white px-4 py-3">
                    <p className="text-[10px] font-medium text-[var(--ink-soft)]">Recipient (exact)</p>
                    <p className="mt-1 font-mono text-sm">{selected.payload.to ?? selected.recipient}</p>
                  </div>
                  <div className="rounded-md border border-[var(--line)] bg-white px-4 py-3">
                    <p className="text-[10px] font-medium text-[var(--ink-soft)]">Attachments</p>
                    <p className="mt-1 text-sm">
                      {selected.payload.attachments?.length
                        ? selected.payload.attachments.map((a) => `${a.label}`).join("\n")
                        : "none"}
                    </p>
                  </div>
                </div>

                <label className="block">
                  <span className="text-xs font-medium text-[var(--ink-soft)]">Subject</span>
                  <input
                    className={`${inputCls} mt-1`}
                    value={draft?.subject ?? ""}
                    readOnly={selected.kind === "structured-change"}
                    onChange={(e) => setDraft((d) => (d ? { ...d, subject: e.target.value } : d))}
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[var(--ink-soft)]">Body</span>
                  <textarea
                    className={`${inputCls} mt-1 font-mono text-xs`}
                    rows={10}
                    value={draft?.body ?? ""}
                    readOnly={selected.kind === "structured-change"}
                    onChange={(e) => setDraft((d) => (d ? { ...d, body: e.target.value } : d))}
                  />
                </label>

                {edited && (
                  <p className="rounded-md border border-amber-400 bg-amber-50 px-4 py-3 text-sm text-amber-950">
                    Unsaved edits. Saving invalidates any previous approval for this item — you must review and approve the new content.
                  </p>
                )}
                {selected.status === "approved" && !approvalValid && (
                  <p className="rounded-md border border-orange-400 bg-orange-50 px-4 py-3 text-sm text-orange-950">
                    Approval invalidated: the content changed after approval.
                  </p>
                )}

                <div className="flex flex-wrap gap-2 border-t border-[var(--line)] pt-4">
                  {selected.kind !== "structured-change" && <Btn
                    variant="ghost"
                    disabled={busy || !edited}
                    onClick={() => draft && decide("edit", draft)}
                  >
                    Save edits
                  </Btn>}
                  <Btn
                    variant="primary"
                    disabled={busy || edited || selected.status === "rejected"}
                    onClick={() => decide("approve")}
                  >
                    {selected.kind === "structured-change" ? "Approve and do it" : "Approve this exact content"}
                  </Btn>
                  <Btn variant="danger" disabled={busy} onClick={() => decide("reject")}>Reject</Btn>
                  {selected.kind !== "structured-change" && <Btn variant="primary" disabled={busy || !approvalValid} onClick={deliver} title={approvalValid ? "" : "Requires a valid approval"}>
                    Deliver (simulation)
                  </Btn>}
                  {selected.kind !== "structured-change" && <Btn variant="ghost" disabled={busy || !approvalValid} onClick={sendReal}>
                    Send real email
                  </Btn>}
                </div>

                {message && <p className="rounded-md border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{message}</p>}
                {error && <p className="rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}

                <p className="text-[11px] text-[var(--ink-soft)]">
                  Content hash <code className="rounded bg-stone-100 px-1">{selected.contentHash.slice(0, 12)}…</code>
                  {selected.approvedHash ? (
                    <>
                      {" "}· approved hash <code className="rounded bg-stone-100 px-1">{selected.approvedHash.slice(0, 12)}…</code>
                    </>
                  ) : null}
                  {" "}· delivery writes to the local simulated mailbox only.
                </p>
              </div>
            </>
          ) : (
            <div className="p-8 text-sm text-[var(--ink-soft)]">Select an item to inspect it.</div>
          )}
        </Panel>
      </div>
    </main>
  );
}

export default function InboxPage() {
  return (
    <Suspense fallback={<main className="pt-10 text-sm text-[var(--ink-soft)]">Loading…</main>}>
      <Inbox />
    </Suspense>
  );
}
