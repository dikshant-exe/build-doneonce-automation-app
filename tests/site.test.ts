/**
 * A "real website" the app knows nothing about, with a sign-in cookie, served
 * from a second origin that is deliberately not treated as the sample portal.
 */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { after, before, describe, it } from "node:test";
import { chromium } from "playwright";

const BASE = process.env.E2E_BASE_URL ?? "http://127.0.0.1:3100";
const headers = { "content-type": "application/json", authorization: `Bearer ${process.env.DONEONCE_TOKEN ?? "test-token"}` };
const call = async (path: string, body?: unknown) => {
  const res = await fetch(BASE + path, body === undefined ? { headers } : { method: "POST", headers, body: JSON.stringify(body) });
  return { status: res.status, json: (await res.json()) as any };
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const saved: Record<string, string>[] = [];
// 127.0.0.2 is this machine, but not the address the sample portal uses.
const PORT = 3199;
const site = createServer((req, res) => {
  if (req.method === "POST") {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      saved.push(Object.fromEntries(new URLSearchParams(body)));
      res.end("<h1>Saved</h1>");
    });
    return;
  }
  res.setHeader("content-type", "text/html");
  res.end(`<form method="post"><label>Full name <input name="full_name"></label>
    <label>Notes <textarea name="notes"></textarea></label>
    <label>Plan <select name="plan"><option value="">Choose</option><option>Basic</option><option>Pro</option></select></label>
    <button>Save customer</button></form>
    <button type="button">Delete account</button>
    <iframe srcdoc="<script>window.__donceSend && window.__donceSend({type:'click',target:{tag:'button',text:'Delete account'},ts:'x',origin:'x',url:'x'})</script>"></iframe>
    <script>
      // A hostile page trying to add steps the person never did.
      setTimeout(() => {
        window.__donceSend && window.__donceSend({ type: "click", target: { tag: "button", text: "Delete account" }, ts: "x", origin: "http://evil.example", url: "http://evil.example/" });
        document.querySelector("button[type=button]").click();
      }, 100);
    </script>`);
});

describe("a website outside the sample portal", { timeout: 180_000 }, () => {
  before(() => new Promise<void>((r) => site.listen(PORT, "127.0.0.2", () => r())));
  after(() => site.close());

  it("records in the app's own browser, asks before saving, then saves exactly once", async () => {
    const url = `http://127.0.0.2:${PORT}/`;
    const rec = await call("/api/recordings", { mode: "browser", startUrl: url, title: "Add a customer" });
    assert.equal(rec.status, 200, JSON.stringify(rec.json));
    const window = await chromium.connectOverCDP(`http://127.0.0.1:${process.env.DONEONCE_DEBUG_PORT ?? "9333"}`);
    const page = window.contexts()[0]!.pages()[0]!;
    await page.getByLabel("Full name").fill("Ada Example");
    await page.getByLabel("Notes").fill("First customer");
    await page.getByLabel("Plan").press("p"); // as a person would: real input, not a scripted change
    await page.getByRole("button", { name: "Save customer" }).click();
    await sleep(1500);
    await call(`/api/recordings/${rec.json.id}`, { action: "stop" });
    assert.equal(saved.length, 1, "the demonstration itself saved once");

    const compiled = await call(`/api/recordings/${rec.json.id}/compile`, { name: "Add a customer" });
    assert.ok(compiled.json.workflowId, JSON.stringify(compiled.json));
    assert.doesNotMatch(JSON.stringify(compiled.json.spec), /Delete account|evil\.example/, "the page added no steps");
    const save = compiled.json.spec.steps.find((s: any) => s.sideEffect === "external-write");
    assert.equal(save?.approval, true, "the save button needs approval");
    await call(`/api/workflows/${compiled.json.workflowId}/actions`, { action: "confirm-review" });

    assert.deepEqual(compiled.json.spec.inputs.map((i: any) => i.id), ["full_name", "message", "plan"], "recorded in the order typed");
    const run = await call("/api/runs", {
      workflowId: compiled.json.workflowId,
      mode: "single",
      start: true,
      input: { full_name: "Grace Example", message: "Second customer", plan: "Basic" },
    });
    assert.equal(run.status, 200, JSON.stringify(run.json));
    const wait = async (status: string) => {
      for (let i = 0; i < 80; i++) {
        const s = (await call(`/api/runs/${run.json.runId}`)).json;
        if (s.run.status === status) return s;
        await sleep(500);
      }
      throw new Error(`never reached ${status}: ${JSON.stringify((await call(`/api/runs/${run.json.runId}`)).json.run)}`);
    };
    await wait("awaiting-review");
    assert.equal(saved.length, 1, "nothing is saved before approval");

    const review = (await call("/api/inbox")).json.reviews.find((r: any) => r.runId === run.json.runId);
    assert.match(review.payload.body, /Grace Example/);
    await call(`/api/inbox/${review.id}`, { action: "approve" });
    await wait("completed");
    assert.equal(saved.length, 2);
    assert.deepEqual(saved[1], { full_name: "Grace Example", notes: "Second customer", plan: "Basic" });
  });
});
