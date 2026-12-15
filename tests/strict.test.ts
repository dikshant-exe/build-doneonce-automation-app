import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { proxy } from "../src/proxy";
import { isDue } from "../src/lib/schedule";
import { LEGAL_VERSION } from "../src/lib/legal";
import { acceptTerms, readSettings, termsAccepted } from "../src/lib/settings";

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
