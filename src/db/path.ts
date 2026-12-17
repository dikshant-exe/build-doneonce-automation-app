import { join, resolve } from "node:path";
import { dataDir } from "@/lib/paths";

/** Local SQLite file. No database server to install. */
export const DB_FILE = process.env.DONEONCE_DB ? resolve(/* turbopackIgnore: true */ process.env.DONEONCE_DB) : join(dataDir(), "doneonce.db");
