/** Copy Next's standalone server, with real files instead of links, into build/server. */
import { cpSync, mkdirSync, readdirSync, rmSync, statSync, copyFileSync, existsSync } from "node:fs";
import { join } from "node:path";

function copy(from, to) {
  if (statSync(from).isDirectory()) {
    mkdirSync(to, { recursive: true });
    for (const name of readdirSync(from)) copy(join(from, name), join(to, name));
  } else copyFileSync(from, to);
}

const out = "build/server";
rmSync("build", { recursive: true, force: true });
// Only what the server needs: nothing else that happens to be in the folder.
mkdirSync(out, { recursive: true });
for (const name of ["server.js", "package.json", ".next", "node_modules"]) copy(join(".next/standalone", name), join(out, name));
cpSync(".next/static", join(out, ".next/static"), { recursive: true });
cpSync("drizzle", join(out, "drizzle"), { recursive: true });
cpSync("LICENSE", join(out, "LICENSE"));
if (existsSync("public")) cpSync("public", join(out, "public"), { recursive: true });
