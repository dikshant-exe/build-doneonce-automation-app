import { readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { mailboxMessages, outbox, recordings, runs, workflows } from "@/db/schema";
import { jsonError, readJson } from "@/lib/api";
import { closeProfile, profileOwner } from "@/lib/browser";
import { dataDir } from "@/lib/paths";
import { isRunActive } from "@/lib/runtime/runner";
import { readSettings, writeSettings } from "@/lib/settings";
import { listRuns } from "@/lib/store";

export const dynamic = "force-dynamic";

/** Remove everything the app has saved. Only the record that you agreed to the terms stays. */
export async function POST(req: Request) {
  const body = (await readJson(req).catch(() => null)) as { confirm?: unknown } | null;
  if (body?.confirm !== "ERASE") return jsonError("Type ERASE to confirm.");
  const owner = profileOwner();
  if ((owner && owner !== "signing in") || (await listRuns(200)).some((r) => isRunActive(r.id)) || (await db.select().from(outbox)).some((m) => m.status === "sending")) {
    return jsonError("Something is recording, running or sending. Stop it first.", 409);
  }
  await closeProfile("signing in");

  await db.run(sql`PRAGMA secure_delete = ON`);
  for (const table of [runs, workflows, recordings, mailboxMessages, outbox]) await db.delete(table);
  await db.run(sql`VACUUM`);

  const { acceptedTerms } = readSettings();
  // Sign-ins, added files, run evidence and settings. The database file stays, now empty.
  for (const name of readdirSync(dataDir())) {
    if (!/\.(db|sqlite)(-\w+)?$/.test(name)) rmSync(join(dataDir(), name), { recursive: true, force: true, maxRetries: 5 });
  }
  writeSettings({ acceptedTerms });
  return NextResponse.json({ erased: true });
}
