import { appendFileSync, readFileSync, renameSync, statSync } from "node:fs";
import { dataDir } from "@/lib/paths";
import { readSettings } from "@/lib/settings";

/** What an outside agent (MCP) is allowed to do. Read and prepare and cancel are separate switches. */
export type Scope = "read" | "prepare" | "cancel";
export const TOOL_SCOPE: Record<string, Scope> = {
  list_workflows: "read",
  describe_workflow: "read",
  get_run_status: "read",
  get_run_outputs: "read",
  prepare_run: "prepare",
  cancel_run: "cancel",
};

export const scopes = (): Record<Scope, boolean> => ({ read: true, prepare: true, cancel: true, ...(readSettings().mcp ?? {}) });
/** A tool is allowed when the global switch and, for an agent, its own permission are both on. */
export const allowed = (tool: string, agent?: { scopes: Record<Scope, boolean> } | null) => {
  const need = TOOL_SCOPE[tool];
  return need ? scopes()[need] && (agent ? agent.scopes[need] : true) : false;
};

export interface AuditEntry {
  at: string;
  tool: string;
  /** Which agent made the call; "owner" means the app itself or the main access token. */
  agent?: string;
  outcome: "ok" | "denied" | "error";
  /** Names of the arguments only. Values (CSV rows, emails) are never written here. */
  args: string[];
  target?: string;
}

const MAX = 1_000_000;
const file = () => `${dataDir("logs")}/mcp-audit.log`;

export function audit(entry: Omit<AuditEntry, "at">) {
  try {
    try {
      if (statSync(file()).size > MAX) renameSync(file(), `${dataDir("logs")}/mcp-audit.1.log`);
    } catch {
      /* no log yet */
    }
    // Agent-chosen text is capped, so one call cannot flood or smuggle content into the log.
    const cut = (t: string) => t.replace(/[^\w .:@/-]/g, "?").slice(0, 40);
    const safe = { ...entry, tool: cut(entry.tool), args: entry.args.slice(0, 20).map(cut), ...(entry.target ? { target: cut(entry.target) } : {}) };
    appendFileSync(file(), `${JSON.stringify({ at: new Date().toISOString(), ...safe })}\n`);
  } catch {
    /* the audit must never break a call */
  }
}

export function recentAudit(limit = 50): AuditEntry[] {
  try {
    const out: AuditEntry[] = [];
    for (const l of readFileSync(file(), "utf8").trim().split("\n").filter(Boolean).slice(-limit * 2).reverse()) {
      try {
        out.push(JSON.parse(l) as AuditEntry); // a damaged line is skipped, not fatal
      } catch {
        /* skip */
      }
      if (out.length >= limit) break;
    }
    return out;
  } catch {
    return [];
  }
}
