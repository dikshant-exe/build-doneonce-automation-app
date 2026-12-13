"use client";

import { useEffect, useRef } from "react";
import { isSensitiveField, type RecordedEvent } from "@/lib/recorder/events";

/**
 * In-app recorder bridge.
 *
 * Attaches capture-phase listeners to the local portal pages while a
 * recording session is active and emits the SAME typed events the Chromium
 * extension emits, so ingestion and compilation are identical either way.
 *
 * Nothing sensitive leaves the page: isSensitiveField() runs first and the
 * value is replaced before the event is serialised.
 */
export default function RecorderBridge() {
  const seqRef = useRef(0);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get("donce_rec");
    if (fromQuery) {
      document.cookie = `donce_record=${encodeURIComponent(fromQuery)}; path=/; max-age=1800`;
    }
    const cookie = document.cookie.split("; ").find((c) => c.startsWith("donce_record="));
    const recordingId = fromQuery ?? (cookie ? decodeURIComponent(cookie.split("=")[1]) : null);
    if (!recordingId) return;
    if (!window.location.pathname.startsWith("/portal")) return;

    const now = () => Math.round(performance.timeOrigin + performance.now()) + seqRef.current++;
    let lastNavigate = "";
    let lastClickHref = "";
    const queue: RecordedEvent[] = [];
    let timer: ReturnType<typeof setTimeout> | null = null;

    const flush = () => {
      if (!queue.length) return;
      const batch = queue.splice(0, queue.length);
      void fetch(`/api/recordings/${recordingId}/events`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ events: batch }),
        keepalive: true,
      }).catch(() => undefined);
    };
    const schedule = () => {
      if (timer) return;
      timer = setTimeout(() => { timer = null; flush(); }, 250);
    };

    const describe = (el: Element | null): RecordedEvent["target"] | undefined => {
      if (!el) return undefined;
      const e = el as HTMLElement;
      const label =
        e.getAttribute("aria-label") ||
        (e.id ? document.querySelector(`label[for="${e.id}"]`)?.textContent?.trim() || "" : "") ||
        e.closest("label")?.textContent?.trim() || "";
      const tag = e.tagName.toLowerCase();
      return {
        tag,
        role: e.getAttribute("role") || (tag === "button" ? "button" : tag === "a" ? "link" : undefined),
        name: (e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 200) || undefined,
        label: label || undefined,
        testId: e.getAttribute("data-testid") || undefined,
        type: e.getAttribute("type") || undefined,
        placeholder: e.getAttribute("placeholder") || undefined,
        href: tag === "a" ? (e as HTMLAnchorElement).href : e.getAttribute("href") || undefined,
        nameAttr: e.getAttribute("name") || undefined,
        text: (e.textContent || "").trim().slice(0, 200) || undefined,
      };
    };

    const push = (ev: {
      type: RecordedEvent["type"];
      target?: RecordedEvent["target"];
      value?: string;
      redacted?: boolean;
      redactionReason?: string;
    }) => {
      if (document.documentElement.dataset.donceExtension) return; // the extension is recording
      queue.push({
        ...ev,
        redacted: ev.redacted ?? false,
        seq: now(),
        ts: new Date().toISOString(),
        origin: window.location.origin,
        url: window.location.href.replace(/[?&]donce_rec=[^&]*/, "").replace(/\?$/, ""),
        source: "in-app",
      } as RecordedEvent);
      schedule();
    };

    const onClick = (e: MouseEvent) => {
      const el = e.target as Element | null;
      if (!el || !window.location.pathname.startsWith("/portal")) return;
      const target = describe(el.closest("a,button,[role=button],input[type=submit]") ?? el);
      if (!target) return;
      if (target.tag === "a" && target.href) lastClickHref = target.href;
      push({ type: "click", target });
    };

    const lastEmitted = new Map<Element, string>();
    const onChange = (e: Event) => {
      const el = e.target as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null;
      if (!el || !window.location.pathname.startsWith("/portal")) return;
      const tag = el.tagName.toLowerCase();
      if (tag !== "select") {
        if (lastEmitted.get(el) === el.value) return; // already recorded this value
        lastEmitted.set(el, el.value);
      } else if (lastEmitted.get(el) === el.value) {
        return;
      } else {
        lastEmitted.set(el, el.value);
      }
      const target = describe(el);
      if (!target) return;
      const sensitive = isSensitiveField({ type: target.type, nameAttr: target.nameAttr, label: target.label, placeholder: target.placeholder });
      if (sensitive.sensitive) {
        push({ type: "fill", target, redacted: true, redactionReason: sensitive.reason });
        return;
      }
      if (tag === "select") {
        push({ type: "select", target, value: el.value });
        return;
      }
      if (tag === "input" || tag === "textarea") {
        push({ type: "fill", target, value: el.value });
      }
    };

    // "change" fires when the field loses focus; "input" is debounced so a
    // single value produces a single recorded action.
    const pendingInputs = new Map<Element, ReturnType<typeof setTimeout>>();
    const onInput = (e: Event) => {
      const el = e.target as Element | null;
      if (!el || !window.location.pathname.startsWith("/portal")) return;
      const existing = pendingInputs.get(el);
      if (existing) clearTimeout(existing);
      pendingInputs.set(
        el,
        setTimeout(() => {
          pendingInputs.delete(el);
          const value = (el as HTMLInputElement).value ?? "";
          if (lastEmitted.get(el) === value) return;
          onChange(e); // onChange marks the value as recorded
        }, 450),
      );
    };
    const onChangeDirect = (e: Event) => {
      const pending = pendingInputs.get(e.target as Element);
      if (pending) {
        clearTimeout(pending);
        pendingInputs.delete(e.target as Element);
      }
      onChange(e);
    };

    window.addEventListener("click", onClick, true);
    window.addEventListener("change", onChangeDirect, true);
    window.addEventListener("input", onInput, true);

    const here = window.location.href;
    const skipNavigate = lastClickHref && here.startsWith(lastClickHref.split("#")[0]);
    if (!skipNavigate && lastNavigate !== here) {
      lastNavigate = here;
      push({ type: "navigate", target: { tag: "document" } });
    }

    return () => {
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("change", onChangeDirect, true);
      window.removeEventListener("input", onInput, true);
      for (const t of pendingInputs.values()) clearTimeout(t);
      if (timer) clearTimeout(timer);
      flush();
    };
  }, []);

  return null;
}
