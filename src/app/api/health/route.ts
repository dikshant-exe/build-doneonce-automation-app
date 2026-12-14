import { createHmac } from "node:crypto";
import pkg from "../../../../package.json";
import { db } from "@/db";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    await db.run(sql`select 1`);
    // Lets the desktop app check it is talking to its own server, without sending the token.
    const challenge = new URL(req.url).searchParams.get("challenge");
    const token = process.env.DONEONCE_TOKEN;
    const proof = challenge && token ? createHmac("sha256", token).update(challenge.slice(0, 100)).digest("hex") : undefined;
    return Response.json({ ok: true, version: pkg.version, proof });
  } catch {
    return Response.json({ ok: false }, { status: 500 });
  }
}
