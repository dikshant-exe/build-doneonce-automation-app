"use client";

import { useEffect, useState } from "react";
import { Panel, PanelHead, Btn, Field, inputCls } from "@/components/ui";
import { call } from "@/lib/client";

const PRESETS: Record<string, { host: string; port: number; secure: boolean }> = {
  Gmail: { host: "smtp.gmail.com", port: 465, secure: true },
  Outlook: { host: "smtp-mail.outlook.com", port: 587, secure: false },
  Yahoo: { host: "smtp.mail.yahoo.com", port: 465, secure: true },
};
const EMPTY_SMTP = { host: "", port: 465, secure: true, user: "", password: "", fromName: "", fromAddress: "" };
const EMPTY_AI = { baseUrl: "", model: "", apiKey: "" };

export default function SettingsPage() {
  const [smtp, setSmtp] = useState({ ...EMPTY_SMTP });
  const [ai, setAi] = useState({ ...EMPTY_AI });
  const [saved, setSaved] = useState({ password: false, key: false });
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [version, setVersion] = useState("");
  const [stopList, setStopList] = useState("");
  const [word, setWord] = useState("");
  const [erased, setErased] = useState("");
  const [signIns, setSignIns] = useState<string>("none");
  const [storage, setStorage] = useState<{ protected: boolean; reason: string } | null>(null);

  const apply = (d: { signIns?: string; storage?: { protected: boolean; reason: string }; doNotEmail?: string[]; smtp: (typeof EMPTY_SMTP & { hasPassword: boolean }) | null; ai: (typeof EMPTY_AI & { hasKey: boolean }) | null }) => {
    setStorage(d.storage ?? null);
    setSignIns(d.signIns ?? "none");
    setStopList((d.doNotEmail ?? []).join("\n"));
    if (d.smtp) setSmtp(d.smtp);
    if (d.ai) setAi(d.ai);
    setSaved({ password: Boolean(d.smtp?.hasPassword), key: Boolean(d.ai?.hasKey) });
  };

  useEffect(() => {
    call<Parameters<typeof apply>[0]>("/api/settings").then(apply).catch((e) => setError(e.message));
    call<{ version: string }>("/api/health").then((d) => setVersion(d.version)).catch(() => undefined);
  }, []);

  const run = async (work: () => Promise<string>) => {
    setError("");
    setNotice("");
    try {
      setNotice(await work());
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const save = (body: object) =>
    run(async () => {
      apply(await call("/api/settings", body));
      return "Saved.";
    });

  return (
    <main className="max-w-2xl space-y-6 pt-6">
      <div>
        <h1 className="text-2xl font-semibold">Settings</h1>
        {storage && (
          <p role="status" className="mt-1 text-sm text-[var(--ink-soft)]">
            {storage.protected ? "Saved passwords and keys are locked with your operating system's secure store." : storage.reason}
          </p>
        )}
        <p className="mt-1 text-sm text-[var(--ink-soft)]">Kept in one private file on this computer. Passwords and keys are never shown again or exported.</p>
      </div>
      {notice && <p role="status" className="rounded-md border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm">{notice}</p>}
      {error && <p role="alert" className="rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}

      <Panel>
        <PanelHead title="Email account" note="Gmail, Outlook and Yahoo need an “app password”, not your normal password. Some work and Outlook accounts block this kind of sign-in." />
        <form
          className="space-y-4 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            void save({ smtp });
          }}
        >
          <div className="flex gap-2">
            {Object.entries(PRESETS).map(([name, p]) => (
              <Btn key={name} variant="ghost" onClick={() => setSmtp({ ...smtp, ...p })}>{name}</Btn>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Server">
              <input className={inputCls} value={smtp.host} onChange={(e) => setSmtp({ ...smtp, host: e.target.value })} required />
            </Field>
            <Field label="Port">
              <input className={inputCls} type="number" value={smtp.port} onChange={(e) => setSmtp({ ...smtp, port: Number(e.target.value) })} required />
            </Field>
            <Field label="Username">
              <input className={inputCls} autoComplete="off" value={smtp.user} onChange={(e) => setSmtp({ ...smtp, user: e.target.value })} />
            </Field>
            <Field label="Password" hint={saved.password ? "Saved. Leave blank to keep it." : undefined}>
              <input className={inputCls} type="password" autoComplete="new-password" value={smtp.password} onChange={(e) => setSmtp({ ...smtp, password: e.target.value })} />
            </Field>
            <Field label="Your name">
              <input className={inputCls} value={smtp.fromName} onChange={(e) => setSmtp({ ...smtp, fromName: e.target.value })} />
            </Field>
            <Field label="Your email address">
              <input className={inputCls} type="email" value={smtp.fromAddress} onChange={(e) => setSmtp({ ...smtp, fromAddress: e.target.value })} required />
            </Field>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={smtp.secure} onChange={(e) => setSmtp({ ...smtp, secure: e.target.checked })} />
            Encrypted from the start (port 465). Other ports switch to encryption after connecting.
          </label>
          <div className="flex flex-wrap gap-2">
            <Btn type="submit">Save email account</Btn>
            <Btn variant="ghost" onClick={() => void run(async () => (await call("/api/settings", { action: "test-email" }), "Signed in. No email was sent."))}>
              Test sign-in
            </Btn>
            <Btn variant="ghost" onClick={() => void run(async () => (await call("/api/settings", { action: "send-test" }), "Test email sent to yourself. Check your inbox."))}>
              Email myself a test
            </Btn>
            <Btn variant="quiet" onClick={() => void save({ smtp: null }).then(() => (setSmtp({ ...EMPTY_SMTP })))}>Remove</Btn>
          </div>
        </form>
      </Panel>

      <Panel>
        <PanelHead title="AI suggestions (optional)" note="Your own account with any OpenAI-compatible service, or a local one such as Ollama. It only ever sees step names, column names and the sentence you type." />
        <form
          className="space-y-4 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            void save({ ai });
          }}
        >
          <Field label="API address" hint="For example https://api.openai.com/v1 or http://127.0.0.1:11434/v1">
            <input className={inputCls} value={ai.baseUrl} onChange={(e) => setAi({ ...ai, baseUrl: e.target.value })} required />
          </Field>
          <Field label="Model">
            <input className={inputCls} value={ai.model} onChange={(e) => setAi({ ...ai, model: e.target.value })} required />
          </Field>
          <Field label="API key" hint={saved.key ? "Saved. Leave blank to keep it." : "Leave blank for a local service."}>
            <input className={inputCls} type="password" autoComplete="new-password" value={ai.apiKey} onChange={(e) => setAi({ ...ai, apiKey: e.target.value })} />
          </Field>
          <div className="flex gap-2">
            <Btn type="submit">Save AI service</Btn>
            <Btn variant="quiet" onClick={() => void save({ ai: null }).then(() => setAi({ ...EMPTY_AI }))}>Remove</Btn>
          </div>
        </form>
      </Panel>

      <Panel>
        <PanelHead title="Do not email" note="People who asked you to stop. One address per line. Dohoro will not send to them." />
        <div className="space-y-3 p-5">
          <textarea className={inputCls} rows={4} aria-label="Addresses not to email" value={stopList} onChange={(e) => setStopList(e.target.value)} />
          <Btn onClick={() => void save({ doNotEmail: stopList })}>Save list</Btn>
        </div>
      </Panel>

      <Panel>
        <PanelHead title="Erase my data" note="Removes workflows, history, files, emails, sign-ins and settings from this computer. It cannot be undone." />
        <div className="space-y-3 p-5">
          <input className={inputCls} aria-label="Type ERASE to confirm" placeholder="Type ERASE to confirm" value={word} onChange={(e) => setWord(e.target.value)} />
          <Btn
            disabled={word !== "ERASE"}
            onClick={() =>
              void call("/api/erase", { confirm: word })
                .then(() => window.location.reload())
                .catch((e) => setErased((e as Error).message))
            }
          >
            Erase everything
          </Btn>
          {erased && <p role="alert" className="text-sm text-red-800">{erased}</p>}
        </div>
      </Panel>

      <Panel>
        <PanelHead title="Website sign-ins" note="The Dohoro browser stays signed in to sites so workflows can run." />
        <p className="px-5 pt-4 text-sm text-[var(--ink-soft)]">
          {signIns === "none"
            ? "No website sign-ins are saved."
            : storage?.protected
              ? signIns === "encrypted"
                ? "Saved sign-ins are encrypted on disk while the browser is closed."
                : "The browser is open or stopped unexpectedly, so sign-ins are readable on disk until it closes. They are locked again when it closes or Dohoro restarts."
              : "Saved sign-ins are stored as ordinary browser files, not encrypted, because no secure store is available here. Anyone who can read this computer's files could read them."}
        </p>
        <div className="p-5">
          <Btn
            variant="danger"
            onClick={() => {
              if (window.confirm("Sign out of every website in the Dohoro browser?"))
                void run(async () => (await call("/api/browser", { action: "forget" }), "Signed out of all websites."));
            }}
          >
            Sign out of all websites
          </Btn>
        </div>
      </Panel>

      <p className="text-xs text-[var(--ink-soft)]">
        Dohoro {version} ·{" "}
        <a className="underline" href="https://github.com/dikshant-exe/build-doneonce-automation-app/releases/latest" target="_blank" rel="noreferrer">
          Check for a newer version
        </a>
      </p>
    </main>
  );
}
