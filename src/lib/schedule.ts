import { z } from "zod";
import { logError } from "@/lib/log";
import { readSettings, writeSettings } from "@/lib/settings";
import { createRun, createStepRows, getSpec, listRuns } from "@/lib/store";
import { startRun } from "@/lib/runtime/runner";
import { validateRunInput } from "@/lib/validate";

/**
 * Repeats a reviewed workflow with the same values, while the app is open. It is
 * an ordinary run: every step that asks for approval still waits for it.
 */
export const scheduleSchema = z.object({
  every: z.enum(["day", "week"]),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  /** 0 is Sunday. Only used for weekly. */
  weekday: z.number().int().min(0).max(6).default(1),
  input: z.record(z.string(), z.string().max(10_000)).default({}),
});
export type Schedule = z.infer<typeof scheduleSchema> & { lastDay?: string; note?: string };

const dayOf = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

/** Due once on its day, from its time onwards. Days the app stayed closed are not made up. */
export function isDue(s: Schedule, now: Date) {
  if (s.every === "week" && now.getDay() !== s.weekday) return false;
  const [hours, minutes] = s.time.split(":").map(Number);
  return s.lastDay !== dayOf(now) && now.getHours() * 60 + now.getMinutes() >= hours! * 60 + minutes!;
}

export const getSchedule = (workflowId: string): Schedule | null => (readSettings().schedules?.[workflowId] as Schedule | undefined) ?? null;

export function setSchedule(workflowId: string, schedule: Schedule | null, now = new Date()) {
  const settings = readSettings();
  const schedules = { ...settings.schedules };
  // Saving a time that has already passed today must not start a run on the spot.
  if (schedule) schedules[workflowId] = isDue({ ...schedule, lastDay: undefined }, now) ? { ...schedule, lastDay: dayOf(now) } : schedule;
  else delete schedules[workflowId];
  writeSettings({ ...settings, schedules });
}

function patch(workflowId: string, change: Partial<Schedule>) {
  const settings = readSettings();
  const current = settings.schedules?.[workflowId];
  if (current) writeSettings({ ...settings, schedules: { ...settings.schedules, [workflowId]: { ...current, ...change } } });
}

async function start(workflowId: string, schedule: Schedule): Promise<string> {
  const spec = await getSpec(workflowId);
  if (!spec) return "";
  if (!spec.provenance.reviewedAt) return "Skipped: review the latest version first.";
  const waiting = (await listRuns(200)).some((r) => r.workflowId === workflowId && ["queued", "running", "paused", "awaiting-review"].includes(r.status) && r.source === "schedule");
  if (waiting) return "Skipped: the last repeat is still waiting for you.";
  if (validateRunInput(spec, schedule.input).length) return "Skipped: the saved values no longer fit this workflow.";
  const run = await createRun({ workflowId, workflowVersion: spec.version, mode: "single", input: schedule.input, source: "schedule" });
  await createStepRows(run.id, spec);
  void startRun(run.id);
  return "";
}

export async function runDue(now = new Date()) {
  for (const [workflowId, raw] of Object.entries(readSettings().schedules ?? {})) {
    const schedule = raw as Schedule;
    if (!isDue(schedule, now)) continue;
    if (!(await getSpec(workflowId))) {
      setSchedule(workflowId, null); // the workflow was deleted
      continue;
    }
    // Marked before it starts, so a crash never makes it run twice.
    patch(workflowId, { lastDay: dayOf(now), note: "" });
    try {
      patch(workflowId, { note: await start(workflowId, schedule) });
    } catch (err) {
      logError("Scheduled run failed to start", err);
      patch(workflowId, { note: "Skipped: it could not be started." });
    }
  }
}
