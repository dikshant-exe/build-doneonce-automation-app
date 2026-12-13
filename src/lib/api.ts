import { NextResponse } from "next/server";

/** Access control for every route lives in src/proxy.ts. */
export function jsonError(message: string, status = 400, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

/** A request body that is a JSON object. Anything else is rejected the same way as broken JSON. */
export async function readJson(req: Request): Promise<any> {
  const body: unknown = await req.json();
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new SyntaxError("Expected a JSON object");
  return body;
}

export function messageOf(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
