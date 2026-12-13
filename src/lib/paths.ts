import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";

/** Everything DoneOnce stores lives here. The desktop app points it at the user's app-data folder. */
export function dataDir(...parts: string[]): string {
  const dir = join(/* turbopackIgnore: true */ resolve(process.env.DONEONCE_DATA ?? "data"), ...parts);
  mkdirSync(dir, { recursive: true });
  return dir;
}
