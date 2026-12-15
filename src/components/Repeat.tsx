"use client";

import { useEffect, useState } from "react";
import { Btn, Panel, PanelHead, inputCls } from "@/components/ui";
import { call } from "@/lib/client";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
interface Saved { every: "day" | "week"; time: string; weekday: number; input: Record<string, string>; note?: string }

export default function Repeat({ workflowId, inputs }: { workflowId: string; inputs: { id: string; label: string }[] }) {
  const [every, setEvery] = useState<"off" | "day" | "week">("off");
  const [time, setTime] = useState("09:00");
  const [weekday, setWeekday] = useState(1);
  const [values, setValues] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    call<{ schedule: Saved | null }>(`/api/workflows/${workflowId}/schedule`)
      .then(({ schedule }) => {
        if (!schedule) return;
        setEvery(schedule.every);
        setTime(schedule.time);
        setWeekday(schedule.weekday);
        setValues(schedule.input);
        setNote(schedule.note ?? "");
      })
      .catch(() => undefined);
  }, [workflowId]);

  const save = async () => {
    setError("");
    setNote("");
    try {
      await call(`/api/workflows/${workflowId}/schedule`, { every, time, weekday, input: values });
      setNote(every === "off" ? "Repeat turned off." : "Repeat saved.");
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Panel>
      <PanelHead title="Repeat" note="Runs only while the app is open. Steps that ask first still wait for you." />
      <div className="space-y-3 p-5 text-sm">
        <div className="flex flex-wrap gap-2">
          <select aria-label="How often" className={inputCls} style={{ width: "auto" }} value={every} onChange={(e) => setEvery(e.target.value as typeof every)}>
            <option value="off">Off</option>
            <option value="day">Every day</option>
            <option value="week">Every week</option>
          </select>
          {every === "week" && (
            <select aria-label="Day" className={inputCls} style={{ width: "auto" }} value={weekday} onChange={(e) => setWeekday(Number(e.target.value))}>
              {DAYS.map((d, i) => (
                <option key={d} value={i}>{d}</option>
              ))}
            </select>
          )}
          {every !== "off" && <input aria-label="Time" type="time" className={inputCls} style={{ width: "auto" }} value={time} onChange={(e) => setTime(e.target.value)} />}
        </div>
        {every !== "off" &&
          inputs.map((i) => (
            <label key={i.id} className="block">
              {i.label}
              <input className={inputCls} value={values[i.id] ?? ""} onChange={(e) => setValues({ ...values, [i.id]: e.target.value })} />
            </label>
          ))}
        <Btn onClick={() => void save()}>Save repeat</Btn>
        {note && <p role="status" className="text-[var(--ink-soft)]">{note}</p>}
        {error && <p role="alert" className="text-red-800">{error}</p>}
      </div>
    </Panel>
  );
}
