/** Repeating a workflow, and erasing everything. Needs the app on 127.0.0.1:3100. */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

const BASE = "http://127.0.0.1:3100";
const headers = { "content-type": "application/json", authorization: "Bearer test-token" };
const api = async (path: string, body?: unknown) => {
  const res = await fetch(BASE + path, body === undefined ? { headers } : { method: "POST", headers, body: JSON.stringify(body) });
  return { status: res.status, json: (await res.json()) as any };
};

describe("repeat and erase", { timeout: 200_000 }, () => {
  let id = "";

  it("will not repeat a workflow nobody reviewed", async () => {
    const made = await api("/api/workflows", {
      schemaVersion: 1, id: "s", version: 1, name: "Open the sample portal", allowedOrigins: [`${BASE}/portal`], inputs: [],
      steps: [{ id: "1", kind: "navigate", label: "Open", locators: [{ strategy: "url", value: `${BASE}/portal`, weight: 90, rationale: "t" }] }],
      provenance: { notes: [] },
    });
    assert.equal(made.status, 200, JSON.stringify(made.json));
    id = made.json.workflowId;
    assert.equal((await api(`/api/workflows/${id}/schedule`, { every: "day", time: "09:00" })).status, 409);
    await api(`/api/workflows/${id}/actions`, { action: "confirm-review" });
    assert.equal((await api(`/api/workflows/${id}/schedule`, { every: "day", time: "25:99" })).status, 422);
  });

  it("starts by itself when the time comes, once", async () => {
    const soon = new Date(Date.now() + 60_000);
    const time = `${String(soon.getHours()).padStart(2, "0")}:${String(soon.getMinutes()).padStart(2, "0")}`;
    assert.equal((await api(`/api/workflows/${id}/schedule`, { every: "day", time })).status, 200);
    const scheduled = async () => (await api("/api/runs")).json.runs.filter((r: any) => r.source === "schedule");
    assert.equal((await scheduled()).length, 0, "not before its time");
    for (let i = 0; i < 130 && !(await scheduled()).length; i++) await new Promise((r) => setTimeout(r, 1000));
    await new Promise((r) => setTimeout(r, 35_000)); // one more check must not start another
    const runs = await scheduled();
    assert.equal(runs.length, 1);
    assert.equal(runs[0].status, "completed", JSON.stringify(runs[0]));
  });

  it("erases everything only when asked properly", async () => {
    await api("/api/settings", { doNotEmail: "a@b.co" });
    assert.equal((await api("/api/erase", { confirm: "yes" })).status, 400);
    const erased = await api("/api/erase", { confirm: "ERASE" });
    assert.equal(erased.status, 200, JSON.stringify(erased.json));
    assert.deepEqual((await api("/api/runs")).json.runs, []);
    assert.deepEqual((await api("/api/settings")).json.doNotEmail, []);
    assert.equal((await api(`/api/workflows/${id}`)).status, 404);
    assert.equal((await api("/api/health")).json.ok, true, "still works afterwards");
  });
});
