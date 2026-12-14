import type { WorkflowSpec } from "@/lib/workflow/schema";

/**
 * An imported workflow was written by someone else, and it will run in a browser
 * that is signed in as you. So it gets less trust than one you taught yourself.
 */

const LOCAL = /^(127\.0\.0\.1|localhost|\[::1\])$/;

function webUrl(value: string): URL | null {
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:" ? u : null;
  } catch {
    return null;
  }
}

/** Only our own sample portal, on our own port. Another local service is not a sample. */
const isSample = (u: URL, port: string) => LOCAL.test(u.hostname) && u.port === port && (u.pathname === "/portal" || u.pathname.startsWith("/portal/"));

export function hardenImported(spec: WorkflowSpec, ownPort: string): { spec: WorkflowSpec } | { error: string } {
  if (spec.steps.length > 300 || spec.inputs.length > 100) return { error: "This workflow is too large to import." };
  const origins = spec.allowedOrigins.map(webUrl);
  if (origins.some((u) => !u)) return { error: "Every allowed website must be a full http or https address." };
  // Check the very target the runner will open, whatever it calls itself.
  const targets = spec.steps.filter((s) => s.kind === "navigate").map((s) => s.locators.find((l) => l.strategy === "url") ?? s.locators[0]);
  const urls = targets.map((t) => webUrl(t?.value ?? ""));
  if (urls.some((u) => !u)) return { error: "This workflow tries to open something that is not a website." };

  // Only a workflow that stays inside the built-in sample portal keeps its own settings.
  const sampleOnly = urls.length > 0 && urls.every((u) => isSample(u!, ownPort)) && origins.every((u) => LOCAL.test(u!.hostname) && u!.port === ownPort);
  return {
    spec: {
      ...spec,
      // A pattern is a regular expression, and a hostile one can freeze the app.
      inputs: spec.inputs.map(({ pattern: _drop, ...input }) => input),
      steps: sampleOnly
        ? spec.steps
        : spec.steps.map((s) =>
            ["click", "press", "select", "upload", "download", "draft"].includes(s.kind)
              ? {
                  ...s,
                  kind: s.kind === "draft" ? ("click" as const) : s.kind,
                  approval: true,
                  sideEffect: "external-write" as const,
                  retries: { max: 0, backoffMs: 0, classify: "external-write" as const },
                }
              : s,
          ),
      provenance: { ...spec.provenance, reviewedAt: undefined }, // the importer must review it
    },
  };
}
