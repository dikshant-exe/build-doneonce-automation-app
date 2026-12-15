import { appendFileSync, renameSync, statSync } from "node:fs";
import { dataDir } from "@/lib/paths";

const MAX_BYTES = 1024 * 1024;

/** Anything that looks like a secret never reaches the log. */
const redact = (text: string) =>
  text
    .replace(/Bearer\s+[\w.~+/-]+=*/gi, "[hidden]")
    .replace(/\bsk-[A-Za-z0-9_-]{10,}/g, "[hidden]")
    .replace(/(authorization|password|passwd|api[-_ ]?key|token|secret|cookie)(["'\s:=]+)[^\s"',}]+/gi, "$1$2[hidden]");

/**
 * A plain error log in the data folder (two files of up to 1 MB), so a problem
 * can be explained afterwards. It holds no page content, values or passwords.
 */
export function logError(what: string, err?: unknown) {
  try {
    const detail = err instanceof Error ? `${err.name}: ${err.message}` : err === undefined ? "" : String(err);
    const file = `${dataDir("logs")}/app.log`;
    try {
      if (statSync(file).size > MAX_BYTES) renameSync(file, `${dataDir("logs")}/app.1.log`);
    } catch {
      /* no log yet */
    }
    appendFileSync(file, `${new Date().toISOString()} ${redact(`${what} ${detail}`).replace(/\s+/g, " ").slice(0, 600)}\n`);
  } catch {
    /* logging must never break the app */
  }
}
