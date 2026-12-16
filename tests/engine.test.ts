import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Browser, Page } from "playwright";
import { launchClean } from "../src/lib/browser";
import { executeStep, StepError } from "../src/lib/runtime/interpreter";
import { validateSpec } from "../src/lib/workflow/schema";

let server: Server, browser: Browser, page: Page, origin: string;
let confirmedHits = 0;

const HOME = `<!doctype html><title>Engine test</title><body>
<button onclick="alert('Saved!')">Say hi</button>
<button onclick="if (confirm('Really delete?')) fetch('/confirmed')">Delete it</button>
<a href="/next" target="_blank">New tab link</a>
<button onclick="window.open('/next')">Open window</button>
<button onclick="document.title='clicked'">Plain</button>
<div id="slot"></div>
<script>setTimeout(()=>{slot.innerHTML='<button onclick="document.title=\\'late\\'">Late button</button>'},1200)</script>
<div style="height:3000px"></div><button onclick="document.title='bottom'">Far below</button>
<iframe srcdoc="<button>Inside frame</button>"></iframe>
</body>`;

before(async () => {
  server = createServer((req, res) => {
    if (req.url === "/confirmed") {
      confirmedHits++;
      return res.end("ok");
    }
    res.setHeader("content-type", "text/html");
    res.end(req.url === "/next" ? "<title>Next page</title><p>Next</p>" : HOME);
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  origin = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  browser = await launchClean();
  page = await (await browser.newContext()).newPage();
});
after(async () => {
  await browser?.close();
  server?.close();
});

const click = async (text: string, timeoutMs = 5000) => {
  const checked = validateSpec({
    schemaVersion: 1, id: "e", version: 1, name: "Engine", description: "", allowedOrigins: [origin], inputs: [],
    steps: [{ id: "s1", kind: "click", label: text, timeoutMs, locators: [{ strategy: "text", value: text, weight: 90 }], sideEffect: "local-write" }],
  });
  assert.ok(checked.ok);
  const spec = (checked as { spec: Parameters<typeof executeStep>[1]["spec"] }).spec;
  return executeStep(spec.steps[0]!, { page, spec, inputs: {}, runDir: mkdtempSync(join(tmpdir(), "eng-")) });
};
const fresh = () => page.goto(origin);
const code = (c: string) => (e: unknown) => e instanceof StepError && e.code === c;

describe("browser engine", () => {
  it("waits for a control that appears after the page loads", async () => {
    await fresh();
    assert.equal(await page.getByText("Late button").count(), 0, "not there yet");
    await click("Late button");
    assert.equal(await page.title(), "late");
  });

  it("scrolls to a control far below the fold", async () => {
    await fresh();
    await click("Far below");
    assert.equal(await page.title(), "bottom");
  });

  it("notes a plain alert in the evidence and carries on", async () => {
    await fresh();
    const r = await click("Say hi");
    assert.deepEqual(r.evidence.alerts, ["Saved!"]);
  });

  it("cancels a confirm, never answers it, and reports the step as not done", async () => {
    await fresh();
    confirmedHits = 0;
    await assert.rejects(click("Delete it"), code("unexpected-dialog"));
    await page.waitForTimeout(300);
    assert.equal(confirmedHits, 0, "the page's destructive request was never sent");
  });

  it("opens a new-tab link in the same tab", async () => {
    await fresh();
    await click("New tab link");
    await page.waitForURL(/\/next$/);
    assert.equal(page.context().pages().length, 1);
  });

  it("closes a window the page opens by itself and says so", async () => {
    await fresh();
    await assert.rejects(click("Open window"), code("popup-closed"));
    await page.waitForTimeout(300);
    assert.equal(page.context().pages().length, 1, "the extra window is gone");
  });

  it("reports a control that never shows up, with evidence, after a short wait", async () => {
    await fresh();
    const started = Date.now();
    await assert.rejects(click("Does not exist"), code("locator-not-found"));
    assert.ok(Date.now() - started < 9000);
  });

  it("does not see inside a frame (unsupported, and reported rather than guessed)", async () => {
    await fresh();
    await assert.rejects(click("Inside frame"), code("locator-not-found"));
  });
});
