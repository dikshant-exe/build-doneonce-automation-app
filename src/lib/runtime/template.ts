/** Deterministic template substitution and value transforms. No eval, ever. */

const PLACEHOLDER = /\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g;

export function substitute(template: string, values: Record<string, unknown>): string {
  const missing: string[] = [];
  const out = template.replace(PLACEHOLDER, (_m, key: string) => {
    const v = Object.hasOwn(values, key) ? values[key] : undefined;
    if (v === undefined || v === null || v === "") {
      missing.push(key);
      return "";
    }
    return String(v);
  });
  if (missing.length) {
    throw new Error(`Missing value for: ${[...new Set(missing)].join(", ")}`);
  }
  return out;
}

export function substituteSafe(template: string, values: Record<string, unknown>): { text: string; missing: string[] } {
  const missing: string[] = [];
  const text = template.replace(PLACEHOLDER, (_m, key: string) => {
    const v = Object.hasOwn(values, key) ? values[key] : undefined;
    if (v === undefined || v === null || v === "") {
      missing.push(key);
      return "";
    }
    return String(v);
  });
  return { text, missing: [...new Set(missing)] };
}

export type Transform = "none" | "trim" | "lower" | "upper" | "date-iso" | "currency";

export function transform(value: string, kind: Transform): string {
  switch (kind) {
    case "trim":
      return value.trim();
    case "lower":
      return value.toLowerCase();
    case "upper":
      return value.toUpperCase();
    case "date-iso": {
      // An ISO date is already a calendar date: never push it through a timezone.
      const iso = /^\s*(\d{4}-\d{2}-\d{2})/.exec(value);
      if (iso) return iso[1]!;
      // Other formats parse as local time, so read the local calendar fields.
      const d = new Date(value);
      if (Number.isNaN(d.getTime())) return value;
      const pad = (n: number) => String(n).padStart(2, "0");
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    }
    case "currency": {
      const n = Number(String(value).replace(/[^0-9.-]/g, ""));
      return Number.isNaN(n) ? value : n.toFixed(2);
    }
    default:
      return value;
  }
}

/** Resolve step bindings against run inputs, producing the value used at runtime. */
export function resolveBindings(
  bindings: { value?: string; input?: string; transform?: Transform }[],
  inputs: Record<string, unknown>,
): { values: Record<string, string>; missing: string[] } {
  const values: Record<string, string> = {};
  const missing: string[] = [];
  for (const b of bindings) {
    const key = b.input ?? b.value ?? "";
    const raw = b.input !== undefined ? (Object.hasOwn(inputs, b.input) ? inputs[b.input] : undefined) : b.value;
    if (raw === undefined || raw === null || raw === "") {
      if (b.input) missing.push(b.input);
      continue;
    }
    values[key] = transform(String(raw), b.transform ?? "none");
  }
  return { values, missing };
}
