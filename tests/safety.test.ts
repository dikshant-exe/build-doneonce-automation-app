/** The ways something could be sent or saved twice, or without a yes. */
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import { describe, it, before, after } from "node:test";
import { compileRecording } from "../src/lib/compile";

const BASE = "http://127.0.0.1:3100";
const SITE = "http://127.0.0.2:3199";
const headers = { "content-type": "application/json", authorization: "Bearer test-token" };

async function api(method: string, path: string, body?: unknown) {
  const res = await fetch(BASE + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: res.status, json: (await res.json()) as any };
}

const click = (text: string, url = "https://app.example.org/x") =>
  compileRecording({
    recordingId: "r",
    events: [{ seq: 1, type: "click", origin: new URL(url).origin, url, ts: new Date().toISOString(), source: "browser", target: { tag: "button", type: "button", text, name: text } }],
  }) as Exclude<ReturnType<typeof compileRecording>, { error: string }>;

describe("nothing happens without a yes, or twice", () => {
  let site: Server;
  let posts = 0;
  let workflowId = "";

  before(async () => {
    site = createServer((req, res) => {
      if (req.method === "POST") posts++;
      res.setHeader("content-type", "text/html");
      res.end(req.method === "POST" ? "<h1>Saved</h1>" : '<form method="post"><button>Register</button></form>');
    });
    await new Promise<void>((r) => site.listen(3199, "127.0.0.2", () => r()));
  });
  after(() => void site.close());

  it("asks before buttons that change things, including ones called draft", () => {
    for (const text of ["Reply", "Follow", "Register", "Checkout", "Send draft", "Some unknown button"]) {
      const step = click(text).spec.steps.at(-1)!;
      assert.deepEqual([text, step.kind, step.approval], [text, "click", true]);
    }
    for (const text of ["Search", "Next", "Show more"]) assert.equal(click(text).spec.steps.at(-1)!.approval, false, text);
  });

  it("refuses an approval after the run was cancelled", async () => {
    const spec = click("Register", `${SITE}/form`).spec;
    spec.steps.unshift({
      id: "s00", kind: "navigate", label: "Open form", locators: [{ strategy: "url", value: `${SITE}/form`, weight: 95, rationale: "test" }],
      bindings: [], timeoutMs: 15000, retries: { max: 1, backoffMs: 100, classify: "read" }, expected: { kind: "none", value: "" },
      sideEffect: "read", recovery: "fail", excluded: false, approval: false,
    });
    const made = await api("POST", "/api/workflows", { packageVersion: 1, exportedAt: new Date().toISOString(), workflows: [spec], includes: { runData: false, credentials: false, sessionState: false, evidence: true } });
    assert.equal(made.status, 200, JSON.stringify(made.json));
    workflowId = made.json.workflowIds[0];
    await api("POST", `/api/workflows/${workflowId}/actions`, { action: "confirm-review" });

    const run = (await api("POST", "/api/runs", { workflowId, mode: "single", input: {} })).json;
    let review: any;
    for (let i = 0; i < 100 && !review; i++) {
      await new Promise((r) => setTimeout(r, 200));
      review = (await api("GET", "/api/inbox")).json.reviews.find((r: any) => r.runId === run.runId && r.status === "pending");
    }
    assert.ok(review, "waits for approval");

    await api("POST", `/api/runs/${run.runId}/control`, { action: "cancel" });
    const late = await api("POST", `/api/inbox/${review.id}`, { action: "approve" });
    assert.equal(late.status, 409, JSON.stringify(late.json));
    await new Promise((r) => setTimeout(r, 1500));
    assert.equal(posts, 0, "nothing was submitted");
    assert.equal((await api("GET", `/api/runs/${run.runId}`)).json.run.status, "cancelled");
  });

  it("does not queue the same email twice", async () => {
    const mail = { action: "compose", csv: "Email\ntwice@example.com", toColumn: "Email", subject: "Once", body: "Hi" };
    assert.equal((await api("POST", "/api/email", mail)).json.added, 1);
    assert.equal((await api("POST", "/api/email", mail)).json.added, 0);
  });

  it("exports steps without what was typed", async () => {
    const spec = (await api("GET", `/api/workflows/${workflowId}`)).json.spec;
    spec.inputs.push({ id: "who", label: "Who", type: "string", required: false, example: "private@example.com", runtimeSupplied: false });
    assert.equal((await api("PATCH", `/api/workflows/${workflowId}`, { spec })).status, 200);
    const out = await api("POST", `/api/workflows/${workflowId}/actions`, { action: "export" });
    assert.equal(out.status, 200, JSON.stringify(out.json));
    assert.ok(!JSON.stringify(out.json.package).includes("private@example.com"));
  });

  it("accepts an attachment larger than 10 MB", async () => {
    const form = new FormData();
    form.append("file", new Blob([new Uint8Array(12 * 1024 * 1024)]), "big.bin");
    const res = await fetch(`${BASE}/api/files`, { method: "POST", headers: { authorization: headers.authorization }, body: form });
    assert.equal(res.status, 200, await res.text().catch(() => ""));
  });
});
