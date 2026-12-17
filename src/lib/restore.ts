import { copyFileSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";
import { DB_FILE } from "@/db/path";
import { dataDir } from "@/lib/paths";
import { logError } from "@/lib/log";

// Kept apart from backup.ts on purpose: this runs before the database is opened.
export const pendingDir = () => join(dataDir(), "restore-pending");

export const restorePending = () => existsSync(join(pendingDir(), "doneonce.db"));

/** Run once at start, before the database is opened. Keeps the old data as a copy. */
export function applyPendingRestore(): boolean {
  const dir = pendingDir();
  if (!existsSync(join(dir, "doneonce.db"))) return false;
  try {
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const keep = join(dataDir(), `before-restore-${stamp}`);
    mkdirSync(join(keep, "files"), { recursive: true });
    if (existsSync(DB_FILE)) copyFileSync(DB_FILE, join(keep, "doneonce.db"));
    for (const name of readdirSync(dataDir("files"))) {
      if (!name.startsWith(".")) renameSync(join(dataDir("files"), name), join(keep, "files", name));
    }
    for (const suffix of ["-wal", "-shm"]) rmSync(DB_FILE + suffix, { force: true });
    renameSync(join(dir, "doneonce.db"), DB_FILE);
    for (const name of readdirSync(join(dir, "files"))) renameSync(join(dir, "files", name), join(dataDir("files"), name));
    rmSync(dir, { recursive: true, force: true });
    return true;
  } catch (err) {
    logError("restore", err);
    return false;
  }
}
