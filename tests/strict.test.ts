import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readFileSync } from "node:fs";
import { logError } from "../src/lib/log";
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
