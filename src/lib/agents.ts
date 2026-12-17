import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { readSettings, writeSettings } from "@/lib/settings";
import type { Scope } from "@/lib/mcp-audit";

/**
 * Keys for outside agents (MCP clients). Each agent has its own key, its own
 * permissions, and a name in the activity log. A key only works on /api/mcp, never
 * on the rest of the app, and only a fingerprint is stored, so it can be shown once.
 */
export interface Agent {
  id: string;
  name: string;
  scopes: Record<Scope, boolean>;
  createdAt: string;
}
interface Stored extends Agent {
  hash: string;
}

export const AGENT_PREFIX = "dhk_";
const hash = (token: string) => createHash("sha256").update(token).digest("hex");
const stored = (): Stored[] => (readSettings().agents ?? []) as Stored[];

export const listAgents = (): Agent[] => stored().map(({ hash: _h, ...a }) => a);

export function createAgent(name: string, scopes: Record<Scope, boolean>): { agent: Agent; token: string } {
  const clean = name.trim().slice(0, 60);
  if (!clean) throw new Error("Give the agent a name.");
  const all = stored();
  if (all.length >= 20) throw new Error("That is the most agents Dohoro allows. Remove one first.");
  const token = AGENT_PREFIX + randomBytes(32).toString("base64url");
  const agent: Agent = { id: randomBytes(6).toString("hex"), name: clean, scopes, createdAt: new Date().toISOString() };
  writeSettings({ ...readSettings(), agents: [...all, { ...agent, hash: hash(token) }] });
  return { agent, token };
}

export function revokeAgent(id: string): boolean {
  const all = stored();
  const next = all.filter((a) => a.id !== id);
  if (next.length === all.length) return false;
  writeSettings({ ...readSettings(), agents: next });
  return true;
}

/** The agent this key belongs to, or null. Compares fingerprints in constant time. */
export function agentForToken(token: string): Agent | null {
  if (!token.startsWith(AGENT_PREFIX) || token.length > 200) return null;
  const want = Buffer.from(hash(token), "hex");
  for (const a of stored()) {
    const have = Buffer.from(a.hash, "hex");
    if (have.length === want.length && timingSafeEqual(have, want)) {
      const { hash: _h, ...agent } = a;
      return agent;
    }
  }
  return null;
}
