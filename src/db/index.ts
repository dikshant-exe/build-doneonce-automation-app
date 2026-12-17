import { DB_FILE } from "@/db/path";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";

export { DB_FILE };

const globalForDb = globalThis as typeof globalThis & { __doneonceDb?: ReturnType<typeof createClient> };
const client = (globalForDb.__doneonceDb ??= createClient({ url: `file:${DB_FILE}` }));

export const db = drizzle(client);
