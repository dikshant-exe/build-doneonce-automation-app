"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Panel, PanelHead, Btn, inputCls } from "@/components/ui";

interface Wf {
  id: string;
  name: string;
  description: string;
  currentVersion: number;
  stepCount: number;
  inputCount: number;
  allowedOrigins: string[];
  updatedAt: string;
}

export default function LibraryPage() {
  const router = useRouter();
  const [workflows, setWorkflows] = useState<Wf[]>([]);
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    fetch("/api/workflows")
      .then((r) => r.json())
      .then((d) => setWorkflows(d.workflows ?? []))
      .catch(() => setError("Could not load workflows"));
  }, []);

  useEffect(load, [load]);

  const act = async (id: string, action: "duplicate" | "export") => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/workflows/${id}/actions`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Action failed");
      if (action === "duplicate") {
        setMessage("Duplicated.");
        load();
      } else {
        const blob = new Blob([JSON.stringify(data.package, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${(data.package.workflows[0]?.name ?? "workflow").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.doneonce.json`;
        a.click();
        URL.revokeObjectURL(url);
        setMessage(
          data.strippedSecretKeys.length
            ? `Exported package. Stripped secret-looking fields: ${data.strippedSecretKeys.join(", ")}`
            : "Exported package. Credentials, session state and run data are excluded by construction.",
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (w: Wf) => {
    if (!window.confirm(`Delete "${w.name}" and its run history? This cannot be undone.`)) return;
    setError("");
    const res = await fetch(`/api/workflows/${w.id}`, { method: "DELETE" }).catch(() => null);
    if (!res?.ok) return setError((await res?.json().catch(() => null))?.error ?? "Could not delete it.");
    setMessage("Deleted.");
    load();
  };

  const importFile = async (file: File) => {
    setBusy(true);
    setError("");
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await fetch("/api/workflows", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(parsed),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Import failed");
      setMessage(
        data.strippedSecretKeys?.length
          ? `Imported. Stripped: ${data.strippedSecretKeys.join(", ")}`
          : "Imported workflow package.",
      );
      load();
      if (data.workflowId) router.push(`/workflows/${data.workflowId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const filtered = workflows.filter(
    (w) =>
      w.name.toLowerCase().includes(query.toLowerCase()) ||
      w.description.toLowerCase().includes(query.toLowerCase()) ||
      w.allowedOrigins.join(" ").toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <main className="space-y-6 pt-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="mt-2 text-2xl font-semibold">Workflows</h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--ink-soft)]">
            Open, copy, or share a workflow as a file. Passwords, keys and run history are never included.
          </p>
        </div>
        <label className="cursor-pointer rounded-md border border-[var(--line)] bg-white px-3.5 py-2 text-sm font-semibold hover:bg-stone-50">
          Import package
          <input
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && importFile(e.target.files[0])}
          />
        </label>
      </div>

      <input className={`${inputCls} max-w-md`} placeholder="Search workflows…" value={query} onChange={(e) => setQuery(e.target.value)} />

      {message && <p className="rounded-md border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{message}</p>}
      {error && <p className="rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}

      <Panel>
        <PanelHead title={`${filtered.length} workflow(s)`} note="Every edit saves a new version" />
        <ul className="divide-y divide-[var(--line)]">
          {filtered.length === 0 && <li className="px-5 py-8 text-sm text-[var(--ink-soft)]">{query ? `No workflows match “${query}”.` : "No workflows yet. Teach a task or import one."}</li>}
          {filtered.map((w) => (
            <li key={w.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <a href={`/workflows/${w.id}`} className="text-sm font-medium hover:text-[var(--accent)]">{w.name}</a>
                  <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-medium text-stone-600">
                    v{w.currentVersion}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-xs text-[var(--ink-soft)]">{w.description}</p>
                <p className="mt-0.5 text-[11px] text-[var(--ink-soft)]">
                  {w.stepCount} steps · {w.inputCount} parameters · allowed: {w.allowedOrigins.map((o) => new URL(o).host + new URL(o).pathname).join(", ") || "—"}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Btn href={`/workflows/${w.id}`} variant="ghost">Open</Btn>
                <Btn onClick={() => act(w.id, "duplicate")} variant="ghost" disabled={busy}>Duplicate</Btn>
                <Btn onClick={() => act(w.id, "export")} variant="ghost" disabled={busy}>Export</Btn>
                <Btn onClick={() => void remove(w)} variant="quiet" disabled={busy}>Delete</Btn>
                <Btn href={`/runs/new?workflowId=${w.id}`} variant="primary">Run</Btn>
              </div>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel>
        <PanelHead title="Portable package contents" note="What an export contains — and what it never contains" />
        <div className="grid gap-4 p-5 text-sm md:grid-cols-2">
          <div>
            <ul className="space-y-1 text-[var(--ink-soft)]">
              <li>✓ Workflow identity, version and description</li>
              <li>✓ Input schema with examples and patterns</li>
              <li>✓ Steps, locators, bindings, retries, expectations</li>
              <li>✓ Origins, capabilities, pre/postconditions, review policy</li>
              <li>✓ Captured evidence (unless disabled at export)</li>
            </ul>
          </div>
          <div>
            <ul className="space-y-1 text-[var(--ink-soft)]">
              <li>✗ Credentials, API keys, tokens</li>
              <li>✗ Cookies, session storage, authorization headers</li>
              <li>✗ Run history, outputs and review decisions</li>
              <li>✗ Mailbox contents and recipient lists</li>
              <li>✗ Any secret-looking key (stripped and reported)</li>
            </ul>
          </div>
        </div>
      </Panel>
    </main>
  );
}
