"use client";

import { useState } from "react";

interface Props {
  to: string;
  subjectPlaceholder: string;
  messagePlaceholder: string;
  attachments: { id: string; file: string; label: string }[];
  invoiceNumber: string;
  clientId: string;
  /** ?sim=ambiguous — persists the draft but fails to acknowledge it. */
  simulateAmbiguous: boolean;
  /** ?sim=changed — the control the user demonstrated is renamed. */
  simulateChanged: boolean;
}

export default function ComposeForm(props: Props) {
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [attachment, setAttachment] = useState("");
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("saving");
    setError("");
    try {
      const res = await fetch("/portal/api/drafts", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(props.simulateAmbiguous ? { "x-simulate": "ambiguous" } : {}),
        },
        body: JSON.stringify({
          to,
          subject,
          message,
          attachmentId: attachment,
          invoiceNumber: props.invoiceNumber,
          clientId: props.clientId,
        }),
      });
      if (res.ok) {
        setState("saved");
      } else {
        const body = await res.json().catch(() => ({}));
        setState("error");
        setError(String(body.error ?? "The mailbox did not confirm the write."));
      }
    } catch (err) {
      setState("error");
      setError(err instanceof Error ? err.message : "Network error");
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5" data-testid="compose-form">
      <div>
        <label htmlFor="to" className="block text-sm font-semibold text-stone-700">To</label>
        <input
          id="to" name="to" type="email" required value={to} onChange={(e) => setTo(e.target.value)}
          placeholder={props.to}
          className="mt-1 w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-stone-900 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-200"
        />
        <p className="mt-1 text-xs text-stone-500">Client contact on file: {props.to}</p>
      </div>

      <div>
        <label htmlFor="subject" className="block text-sm font-semibold text-stone-700">Subject</label>
        <input
          id="subject" name="subject" required value={subject} onChange={(e) => setSubject(e.target.value)}
          placeholder={props.subjectPlaceholder}
          className="mt-1 w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-stone-900 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-200"
        />
      </div>

      <div>
        <label htmlFor="message" className="block text-sm font-semibold text-stone-700">Message</label>
        <textarea
          id="message" name="message" rows={7} required value={message} onChange={(e) => setMessage(e.target.value)}
          placeholder={props.messagePlaceholder}
          className="mt-1 w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-stone-900 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-200"
        />
      </div>

      <div>
        <label htmlFor="attachment" className="block text-sm font-semibold text-stone-700">Attachment</label>
        <select
          id="attachment" name="attachment" required value={attachment} onChange={(e) => setAttachment(e.target.value)}
          className="mt-1 w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-stone-900 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-200"
        >
          <option value="">Select an invoice PDF</option>
          {props.attachments.map((a) => (
            <option key={a.id} value={a.id} data-file={a.file}>{a.label}</option>
          ))}
        </select>
        <p className="mt-1 text-xs text-stone-500">Only invoices raised for this client are listed.</p>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          data-testid={props.simulateChanged ? undefined : "create-draft"}
          data-action={props.simulateChanged ? undefined : "create-draft"}
          className="rounded-md bg-amber-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2"
        >
          {props.simulateChanged ? "File this message" : "Create draft"}
        </button>
        <span className="text-xs text-stone-500">Creates a draft in the simulated mailbox. Nothing is sent.</span>
      </div>

      {state === "saved" && (
        <p id="draft-confirm" role="status" className="rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
          Draft saved — open the simulated mailbox to see it.
        </p>
      )}
      {state === "error" && (
        <p role="alert" className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900">
          {error}
        </p>
      )}
    </form>
  );
}
