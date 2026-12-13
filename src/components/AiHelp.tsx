"use client";

import { useState } from "react";
import { Panel, PanelHead, Btn } from "@/components/ui";
import { call } from "@/lib/client";

interface Suggestion {
  name: string;
  description: string;
  explanation: string;
  risks: string[];
}

export default function AiHelp({ workflowId, onUse }: { workflowId: string; onUse: (name: string, description: string) => void }) {
  const [out, setOut] = useState<Suggestion | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const askAi = async () => {
    setBusy(true);
    setError("");
    try {
      setOut(await call<Suggestion>("/api/ai", { action: "explain", workflowId }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel>
      <PanelHead
        title="AI help (optional)"
        note="Sends the saved step names and field names to your AI service. Nothing is changed unless you choose to."
        right={<Btn variant="ghost" disabled={busy} onClick={() => void askAi()}>{busy ? "Asking…" : "Explain this workflow"}</Btn>}
      />
      {(out || error) && (
        <div className="space-y-2 p-5 text-sm">
          {error && <p role="alert" className="text-red-800">{error}</p>}
          {out && (
            <>
              <p className="font-medium">{out.name}</p>
              <p className="text-[var(--ink-soft)]">{out.description}</p>
              <p>{out.explanation}</p>
              {out.risks.length > 0 && (
                <ul className="list-disc pl-5">
                  {out.risks.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              )}
              <Btn variant="ghost" onClick={() => onUse(out.name, out.description)}>Use this name and description</Btn>
            </>
          )}
        </div>
      )}
    </Panel>
  );
}
