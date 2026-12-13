import { join, resolve } from "node:path";
import { dataDir } from "@/lib/paths";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";

/** Local SQLite file. No database server to install. */
export const DB_FILE = process.env.DONEONCE_DB ? resolve(/* turbopackIgnore: true */ process.env.DONEONCE_DB) : join(dataDir(), "doneonce.db");

const globalForDb = globalThis as typeof globalThis & { __doneonceDb?: ReturnType<typeof createClient> };
const client = (globalForDb.__doneonceDb ??= createClient({ url: `file:${DB_FILE}` }));

export const db = drizzle(client);
