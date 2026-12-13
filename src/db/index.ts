import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";

/** Local SQLite file. No database server to install. */
export const DB_FILE = resolve(/* turbopackIgnore: true */ process.cwd(), process.env.DONEONCE_DB ?? "data/doneonce.db");
mkdirSync(dirname(DB_FILE), { recursive: true });

const globalForDb = globalThis as typeof globalThis & { __doneonceDb?: ReturnType<typeof createClient> };
const client = (globalForDb.__doneonceDb ??= createClient({ url: `file:${DB_FILE}` }));

export const db = drizzle(client);
