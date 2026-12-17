import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { createClient } from "@libsql/client";
import { db } from "@/db";
import { sql } from "drizzle-orm";
import { dataDir } from "@/lib/paths";
import { pendingDir as pending } from "@/lib/restore";

/**
 * Backup and restore of your work: workflows, run history, emails and uploaded files.
 *
 * Deliberately NOT included: saved passwords and keys, and website sign-ins. They
 * are tied to this computer's secure store and would be useless (or unsafe) elsewhere.
 * Add them again after restoring on a new computer.
 *
 * Restore is two steps so the database is never swapped while in use: the file is
 * checked and put aside, and it is applied the next time Dohoro starts. The old
 * data is kept next to it as a copy.
 */
const MAGIC = Buffer.from("DHBK1");
const MAX_BYTES = 500 * 1024 * 1024;

export async function createBackup(): Promise<Buffer> {
  const tmp = join(dataDir(), `backup-${Date.now()}.db`);
  // A consistent copy even while Dohoro is running.
  await db.run(sql.raw(`VACUUM INTO '${tmp.replaceAll("'", "''")}'`));
  try {
    const parts: Buffer[] = [];
    const add = (name: string, data: Buffer) => {
      const n = Buffer.from(name, "utf8");
      const head = Buffer.alloc(8);
      head.writeUInt32BE(n.length, 0);
      head.writeUInt32BE(data.length, 4);
      parts.push(head, n, data);
    };
    add("db", readFileSync(tmp));
    const dir = dataDir("files");
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (!name.startsWith(".") && statSync(path).isFile()) add(`files/${name}`, readFileSync(path));
    }
    const out = Buffer.concat([MAGIC, gzipSync(Buffer.concat(parts))]);
    if (out.length > MAX_BYTES) throw new Error("Your data is too large to back up in one file.");
    return out;
  } finally {
    rmSync(tmp, { force: true });
  }
}

interface Entry {
  name: string;
  data: Buffer;
}

function parse(blob: Buffer): Entry[] {
  if (blob.length < 8 || !blob.subarray(0, MAGIC.length).equals(MAGIC)) throw new Error("That is not a Dohoro backup file.");
  let raw: Buffer;
  try {
    raw = gunzipSync(blob.subarray(MAGIC.length), { maxOutputLength: MAX_BYTES * 2 });
  } catch {
    throw new Error("That backup file is damaged.");
  }
  const entries: Entry[] = [];
  let at = 0;
  while (at < raw.length) {
    if (at + 8 > raw.length) throw new Error("That backup file is damaged.");
    const nameLen = raw.readUInt32BE(at);
    const dataLen = raw.readUInt32BE(at + 4);
    if (nameLen > 300 || at + 8 + nameLen + dataLen > raw.length) throw new Error("That backup file is damaged.");
    const name = raw.subarray(at + 8, at + 8 + nameLen).toString("utf8");
    entries.push({ name, data: raw.subarray(at + 8 + nameLen, at + 8 + nameLen + dataLen) });
    at += 8 + nameLen + dataLen;
  }
  for (const e of entries) {
    const ok = e.name === "db" || (e.name.startsWith("files/") && e.name.slice(6) === basename(e.name.slice(6)) && !e.name.slice(6).startsWith("."));
    if (!ok) throw new Error("That backup file contains something unexpected, so it was not used.");
  }
  if (entries.filter((e) => e.name === "db").length !== 1) throw new Error("That backup file has no database.");
  return entries;
}

/** Checks the backup and sets it aside. Nothing changes until Dohoro restarts. */
export async function stageRestore(blob: Buffer): Promise<{ workflows: number; files: number }> {
  const entries = parse(blob);
  const dir = pending();
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(join(dir, "files"), { recursive: true });
  const dbPath = join(dir, "doneonce.db");
  writeFileSync(dbPath, entries.find((e) => e.name === "db")!.data);
  const client = createClient({ url: `file:${dbPath}` });
  let workflows = 0;
  try {
    const check = await client.execute("PRAGMA integrity_check");
    if (String(check.rows[0]?.[0]) !== "ok") throw new Error("integrity");
    workflows = Number((await client.execute("SELECT count(*) AS n FROM workflows")).rows[0]?.[0] ?? 0);
  } catch {
    rmSync(dir, { recursive: true, force: true });
    throw new Error("The database inside that backup is damaged or is not from Dohoro, so it was not used.");
  } finally {
    client.close();
  }
  let files = 0;
  for (const e of entries.filter((x) => x.name.startsWith("files/"))) {
    writeFileSync(join(dir, "files", e.name.slice(6)), e.data);
    files++;
  }
  return { workflows, files };
}
