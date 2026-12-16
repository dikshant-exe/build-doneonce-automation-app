import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readFileSync } from "node:fs";
import { logError } from "../src/lib/log";
import { migrate } from "drizzle-orm/libsql/migrator";
import { proxy } from "../src/proxy";
import { isDue } from "../src/lib/schedule";
import { LEGAL_VERSION } from "../src/lib/legal";
import { acceptTerms, publicSettings, readSettings, saveSettings, termsAccepted } from "../src/lib/settings";

// The desktop app's rule: no token, nothing.
describe("desktop access", () => {
  const ask = (path: string, headers: Record<string, string> = {}, method = "GET") =>
    proxy(new NextRequest(`http://127.0.0.1:47821${path}`, { method, headers: { host: "127.0.0.1:47821", ...headers } })).status;

  it("needs the app's token even to read, and even with a copied origin", () => {
    process.env.DONEONCE_STRICT = "1";
    process.env.DONEONCE_TOKEN = "t";
    assert.equal(ask("/api/settings"), 401);
    assert.equal(ask("/api/email", { origin: "http://127.0.0.1:47821" }, "POST"), 401);
    assert.equal(ask("/api/health"), 200);
    assert.equal(ask("/api/settings", { authorization: "Bearer t" }), 200);
    assert.equal(ask("/api/email", { authorization: "Bearer t", origin: "https://evil.example" }, "POST"), 403);
  });
});

describe("first-run agreement", () => {
  it("asks until you agree, and remembers which version", () => {
    process.env.DONEONCE_DATA = mkdtempSync(join(tmpdir(), "terms-"));
    delete process.env.DONEONCE_ACCEPTED;
    assert.equal(termsAccepted(), false);
    acceptTerms();
    assert.equal(termsAccepted(), true);
    assert.equal(readSettings().acceptedTerms?.version, LEGAL_VERSION);
  });
});

describe("repeat schedule", () => {
  const base = { every: "day" as const, time: "09:00", weekday: 1, input: {} };
  const at = (h: number) => new Date(2026, 11, 14, h, 0); // a Monday

  it("runs once a day, from its time, on its day", () => {
    assert.equal(isDue(base, at(8)), false);
    assert.equal(isDue(base, at(9)), true);
    assert.equal(isDue({ ...base, lastDay: "2026-12-14" }, at(10)), false);
    assert.equal(isDue({ ...base, every: "week", weekday: 2 }, at(10)), false);
    assert.equal(isDue({ ...base, every: "week", weekday: 1 }, at(10)), true);
  });
});

describe("abuse limits", () => {
  it("slows down pairing-code guessing", () => {
    process.env.DONEONCE_STRICT = "";
    const guess = () =>
      proxy(new NextRequest("http://127.0.0.1:47821/api/recordings/pair", { method: "POST", headers: { host: "127.0.0.1:47821", origin: "chrome-extension://abc" } })).status;
    const codes = Array.from({ length: 25 }, guess);
    assert.equal(codes[0], 200);
    assert.equal(codes[24], 429);
  });
});

describe("error log", () => {
  it("explains problems without keeping secrets", () => {
    const dir = mkdtempSync(join(tmpdir(), "log-"));
    process.env.DONEONCE_DATA = dir;
    logError("Send failed", new Error("password=hunter2 Authorization: Bearer abc.def sk-abcdefghijklmnop"));
    const text = readFileSync(join(dir, "logs", "app.log"), "utf8");
    assert.match(text, /Send failed/);
    assert.doesNotMatch(text, /hunter2|abc\.def|sk-abcdef/);
  });
});

describe("saved passwords", () => {
  const smtp = { host: "mail.example.com", port: 587, secure: false, user: "sen", password: "hunter2-secret", fromName: "Sen", fromAddress: "sen@example.com" };
  const onDisk = () => readFileSync(join(process.env.DONEONCE_DATA!, "settings.json"), "utf8");

  it("are locked on disk with the key, and still work in the app", () => {
    process.env.DONEONCE_DATA = mkdtempSync(join(tmpdir(), "vault-"));
    process.env.DONEONCE_KEY = Buffer.alloc(32, 7).toString("base64");
    saveSettings({ smtp });
    assert.doesNotMatch(onDisk(), /hunter2-secret/);
    assert.match(onDisk(), /enc:v1:/);
    assert.equal(readSettings().smtp?.password, "hunter2-secret");
    assert.equal(publicSettings().storage.protected, true);
    assert.equal(JSON.stringify(publicSettings()).includes("hunter2"), false);
  });

  it("an older plaintext password is locked the next time the keychain is there", () => {
    process.env.DONEONCE_DATA = mkdtempSync(join(tmpdir(), "vault-"));
    delete process.env.DONEONCE_KEY;
    saveSettings({ smtp });
    assert.match(onDisk(), /hunter2-secret/);
    assert.equal(publicSettings().storage.protected, false);
    process.env.DONEONCE_KEY = Buffer.alloc(32, 7).toString("base64");
    assert.equal(readSettings().smtp?.password, "hunter2-secret");
    assert.doesNotMatch(onDisk(), /hunter2-secret/);
  });

  it("cannot be unlocked with another key, and the app asks for the password again", () => {
    process.env.DONEONCE_DATA = mkdtempSync(join(tmpdir(), "vault-"));
    process.env.DONEONCE_KEY = Buffer.alloc(32, 7).toString("base64");
    saveSettings({ smtp });
    process.env.DONEONCE_KEY = Buffer.alloc(32, 9).toString("base64");
    assert.equal(readSettings().smtp?.password, "");
    assert.equal(publicSettings().smtp?.hasPassword, false);
    delete process.env.DONEONCE_KEY;
  });
});

describe("interrupted run", () => {
  it("is marked interrupted after a restart, and a write that may have happened is not replayed", async () => {
    process.env.DONEONCE_DB = join(mkdtempSync(join(tmpdir(), "restart-")), "t.db");
    const { db } = await import("../src/db");
    await migrate(db, { migrationsFolder: "drizzle" });
    const { createRun, createStepRows, createWorkflowFromSpec, getRun, listSteps, patchRun } = await import("../src/lib/store");
    const { reconcileInterruptedRuns } = await import("../src/lib/runtime/runner");
    const { runSteps } = await import("../src/db/schema");
    const { eq } = await import("drizzle-orm");
    const { validateSpec } = await import("../src/lib/workflow/schema");
    const checked = validateSpec({
      schemaVersion: 1, id: "r", version: 1, name: "Restart test", description: "", allowedOrigins: ["http://127.0.0.1:3100"], inputs: [],
      steps: [
        { id: "a", kind: "navigate", label: "Open", sideEffect: "read" },
        { id: "b", kind: "click", label: "Save", sideEffect: "external-write", retries: { max: 0, backoffMs: 0, classify: "external-write" } },
      ],
    });
    assert.ok(checked.ok, JSON.stringify(checked));
    const spec = (checked as { spec: Parameters<typeof createStepRows>[1] }).spec;
    const wf = await createWorkflowFromSpec(spec, { note: "test" });
    const run = await createRun({ workflowId: wf.id, workflowVersion: 1, mode: "single", input: {} });
    await createStepRows(run.id, spec);
    // The server died while both steps were mid-flight.
    await db.update(runSteps).set({ status: "running" }).where(eq(runSteps.runId, run.id));
    await patchRun(run.id, { status: "running" });

    await reconcileInterruptedRuns();

    assert.equal((await getRun(run.id))!.status, "interrupted");
    const steps = await listSteps(run.id);
    assert.equal(steps.find((x) => x.stepId === "a")!.status, "pending", "a read may simply run again");
    assert.equal(steps.find((x) => x.stepId === "b")!.status, "uncertain", "a write that may have happened is never replayed");
  });
});
