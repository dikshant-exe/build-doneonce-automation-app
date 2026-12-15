import { logError } from "@/lib/log";
import { NextResponse } from "next/server";

/** Access control for every route lives in src/proxy.ts. */
export function jsonError(message: string, status = 400, extra: Record<string, unknown> = {}) {
  if (status >= 500) logError(`HTTP ${status}`, message);
  return NextResponse.json({ error: message, ...extra }, { status });
}

const MAX_JSON = 5 * 1024 * 1024;

/** A request body that is a JSON object. Anything else is rejected the same way as broken JSON. */
export async function readJson(req: Request): Promise<any> {
  if (Number(req.headers.get("content-length") ?? 0) > MAX_JSON) throw new SyntaxError("Too large");
  const text = await req.text();
  if (text.length > MAX_JSON) throw new SyntaxError("Too large");
  const body: unknown = JSON.parse(text);
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new SyntaxError("Expected a JSON object");
  return body;
}

export function messageOf(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
