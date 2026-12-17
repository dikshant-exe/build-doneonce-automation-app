/** Bad input, failures, deleting, history, and phone-sized screens. */
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { chromium } from "playwright";

const BASE = "http://127.0.0.1:3100";
const headers = { "content-type": "application/json", authorization: "Bearer test-token" };
const example = readFileSync("examples/invoice-email.dohoro.json", "utf8");

async function send(method: string, path: string, body?: string) {
  const res = await fetch(BASE + path, { method, headers, body });
  const text = await res.text();
  return { status: res.status, text };
}
const json = async (method: string, path: string, body?: unknown) => {
  const r = await send(method, path, body === undefined ? undefined : JSON.stringify(body));
  return { status: r.status, body: JSON.parse(r.text) as any };
};

describe("errors and housekeeping", () => {
  let workflowId = "";

  it("answers bad input with a clear 4xx, never a crash", async () => {
    workflowId = (await json("POST", "/api/workflows", JSON.parse(example))).body.workflowIds[0];
    const routes = ["recordings", "runs", "preflight", "workflows", "email", "ai", "settings", "mcp", "browser", "recordings/x", "inbox/x", "runs/x/control", "runs/x/repair", "runs/x/items/y", `workflows/${workflowId}/actions`];
    const bodies = ["", "null", "[]", "5", "{bad", '{"workflowId":{}}', '{"title":5}', `{"workflowId":"${workflowId}","mode":"batch","csv":5}`, '{"mode":"browser","startUrl":"javascript:alert(1)"}'];
    const crashed: string[] = [];
    for (const route of routes) {
      for (const body of bodies) {
        // These two are valid: an untitled portal recording.
        if (route === "recordings" && ["", "null", "[]", "5", "{bad", '{"workflowId":{}}'].includes(body)) continue;
        const r = await send("POST", `/api/${route}`, body || undefined);
        if (r.status >= 500) crashed.push(`${route} ${body} -> ${r.status}`);
      }
    }
    assert.deepEqual(crashed, []);
    assert.equal((await send("PATCH", `/api/workflows/${workflowId}`, "null")).status, 400);
  });

  it("refuses a file with more rows than the limit, with a plain message", async () => {
    await json("POST", `/api/workflows/${workflowId}/actions`, { action: "confirm-review" });
    await json("POST", "/api/settings", { action: "limits", limits: { emailsPerDay: 100, maxRows: 3 } });
    try {
      const csv = "Name\n" + ["a", "b", "c", "d"].join("\n");
      const r = await json("POST", "/api/runs", { workflowId, mode: "batch", csv, mapping: {} });
      assert.equal(r.status, 422, JSON.stringify(r.body));
      assert.match(r.body.error, /limit is 3/);
    } finally {
      await json("POST", "/api/settings", { action: "limits", limits: { emailsPerDay: 100, maxRows: 500 } });
    }
  });

  it("downloads a backup and refuses a file that is not one", async () => {
    const res = await fetch(`${BASE}/api/backup`, { headers });
    assert.equal(res.status, 200);
    const file = Buffer.from(await res.arrayBuffer());
    assert.equal(file.subarray(0, 5).toString(), "DHBK1");
    assert.ok(!file.includes("app-pass"));
    const bad = await fetch(`${BASE}/api/backup`, { method: "POST", headers: { authorization: headers.authorization }, body: "not a backup" });
    assert.equal(bad.status, 422);
    assert.match(((await bad.json()) as { error: string }).error, /not a Dohoro backup/);
  });

  it("recovers from a damaged settings file", async () => {
    writeFileSync(join(process.env.DONEONCE_DATA!, "settings.json"), "{ not json");
    const r = await json("GET", "/api/settings");
    assert.equal(r.status, 200);
    assert.equal(r.body.smtp, null);
  });

  it("deletes runs and workflows", async () => {
    await json("POST", `/api/workflows/${workflowId}/actions`, { action: "confirm-review" });
    const input = { recipient: "a@example.com", subject: "S", message: "M", attachment: "INV-1041" };
    const run = (await json("POST", "/api/runs", { workflowId, mode: "single", input, start: false })).body;
    assert.equal((await json("GET", "/api/runs")).body.runs[0].workflowName, "Prepare invoice email");
    assert.equal((await json("DELETE", `/api/runs/${run.runId}`)).status, 200);
    assert.equal((await json("GET", `/api/runs/${run.runId}`)).status, 404);

    const again = (await json("POST", "/api/runs", { workflowId, mode: "single", input, start: false })).body;
    assert.equal((await json("DELETE", `/api/workflows/${workflowId}`)).status, 200);
    assert.equal((await json("GET", `/api/runs/${again.runId}`)).status, 404);
    assert.equal((await json("DELETE", `/api/workflows/${workflowId}`)).status, 404);
  });

  it("works on a phone, and says when something is wrong", async () => {
    const id = (await json("POST", "/api/workflows", JSON.parse(example))).body.workflowIds[0];
    await json("POST", `/api/workflows/${id}/actions`, { action: "confirm-review" });
    await json("POST", "/api/runs", { workflowId: id, mode: "single", start: false, input: { recipient: "a@example.com", subject: "S", message: "M", attachment: "INV-1041" } });
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage({ viewport: { width: 360, height: 800 } });
      const crashes: string[] = [];
      page.on("pageerror", (e) => crashes.push(e.message));
      for (const path of ["/", "/teach", "/library", "/runs/new", `/runs/new?workflowId=${id}`, "/runs", "/inbox", "/email", "/settings", `/workflows/${id}`]) {
        await page.goto(BASE + path);
        await page.waitForTimeout(800);
        const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        assert.ok(extra <= 0, `${path} is ${extra}px wider than the screen`);
      }

      await page.goto(`${BASE}/runs/new?workflowId=nope`);
      await page.getByText("Workflow not found").waitFor();

      await page.goto(`${BASE}/runs`);
      page.on("dialog", (d) => void d.accept());
      await page.getByTestId("history-row").first().getByRole("button", { name: "Delete" }).click();
      await page.getByText("No runs yet").waitFor();

      await page.route("**/api/**", (r) => r.abort());
      for (const path of ["/inbox", "/teach", "/runs/new", "/runs", "/email"]) {
        await page.goto(BASE + path);
        await page.getByText("Can’t reach Dohoro. Check that it is still running; this page").waitFor({ timeout: 8000 });
      }
      assert.deepEqual(crashes, []);
    } finally {
      await browser.close();
    }
  });
});
