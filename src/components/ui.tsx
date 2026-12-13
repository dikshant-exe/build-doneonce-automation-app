import type { ReactNode } from "react";

export const STATUS_TONE: Record<string, { bg: string; fg: string; dot: string; label: string }> = {
  completed: { bg: "bg-emerald-50", fg: "text-emerald-800", dot: "bg-emerald-600", label: "Completed" },
  recording: { bg: "bg-red-50", fg: "text-red-700", dot: "bg-red-600", label: "Recording" },
  paused: { bg: "bg-amber-50", fg: "text-amber-800", dot: "bg-amber-600", label: "Paused" },
  "awaiting-review": { bg: "bg-amber-50", fg: "text-amber-900", dot: "bg-amber-600", label: "Awaiting review" },
  running: { bg: "bg-ochre-50", fg: "text-amber-900", dot: "bg-amber-700", label: "Running" },
  queued: { bg: "bg-stone-100", fg: "text-stone-700", dot: "bg-stone-500", label: "Queued" },
  pending: { bg: "bg-stone-100", fg: "text-stone-700", dot: "bg-stone-500", label: "Pending" },
  failed: { bg: "bg-red-50", fg: "text-red-800", dot: "bg-red-600", label: "Failed" },
  blocked: { bg: "bg-red-50", fg: "text-red-800", dot: "bg-red-600", label: "Blocked" },
  "needs-attention": { bg: "bg-red-50", fg: "text-red-800", dot: "bg-red-600", label: "Needs attention" },
  "preflight-blocked": { bg: "bg-red-50", fg: "text-red-800", dot: "bg-red-600", label: "Preflight blocked" },
  uncertain: { bg: "bg-orange-50", fg: "text-orange-900", dot: "bg-orange-600", label: "Uncertain" },
  interrupted: { bg: "bg-orange-50", fg: "text-orange-900", dot: "bg-orange-600", label: "Interrupted" },
  skipped: { bg: "bg-stone-100", fg: "text-stone-600", dot: "bg-stone-400", label: "Skipped" },
  cancelled: { bg: "bg-stone-100", fg: "text-stone-600", dot: "bg-stone-400", label: "Cancelled" },
  approved: { bg: "bg-emerald-50", fg: "text-emerald-800", dot: "bg-emerald-600", label: "Approved" },
  rejected: { bg: "bg-red-50", fg: "text-red-800", dot: "bg-red-600", label: "Rejected" },
  invalidated: { bg: "bg-orange-50", fg: "text-orange-900", dot: "bg-orange-600", label: "Approval invalidated" },
  sent: { bg: "bg-emerald-50", fg: "text-emerald-800", dot: "bg-emerald-600", label: "Delivered (sim)" },
  "email-sent": { bg: "bg-emerald-50", fg: "text-emerald-800", dot: "bg-emerald-600", label: "Sent" },
  sending: { bg: "bg-stone-100", fg: "text-stone-700", dot: "bg-stone-500", label: "Sending" },
  draft: { bg: "bg-stone-100", fg: "text-stone-700", dot: "bg-stone-500", label: "Draft" },
  stopped: { bg: "bg-stone-100", fg: "text-stone-700", dot: "bg-stone-500", label: "Stopped" },
};

export function StatusChip({ status, pulse = false }: { status: string; pulse?: boolean }) {
  const tone = STATUS_TONE[status] ?? { bg: "bg-stone-100", fg: "text-stone-700", dot: "bg-stone-500", label: status };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ${tone.bg} ${tone.fg}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${tone.dot} ${pulse || status === "running" || status === "recording" ? "rec-dot" : ""}`} />
      {tone.label}
    </span>
  );
}

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-md border border-[var(--line)] bg-[var(--bg-raised)] ${className}`}>
      {children}
    </section>
  );
}

export function PanelHead({ title, note, right }: { title: string; note?: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--line)] px-5 py-4">
      <div>
        <h2 className="text-sm font-medium text-[var(--ink)]">{title}</h2>
        {note && <p className="mt-0.5 text-xs text-[var(--ink-soft)]">{note}</p>}
      </div>
      {right}
    </div>
  );
}

export function Btn({
  children,
  onClick,
  href,
  variant = "primary",
  disabled = false,
  type = "button",
  title,
  className = "",
}: {
  children: ReactNode;
  onClick?: () => void;
  href?: string;
  variant?: "primary" | "ghost" | "danger" | "quiet";
  disabled?: boolean;
  type?: "button" | "submit";
  title?: string;
  className?: string;
}) {
  const base =
    `inline-flex items-center justify-center gap-1.5 rounded-md px-3.5 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${className}`;
  const styles = {
    primary: "bg-[var(--accent)] text-white hover:brightness-110",
    ghost: "border border-[var(--line)] bg-white text-[var(--ink)] hover:bg-stone-50",
    danger: "border border-red-300 bg-red-50 text-red-800 hover:bg-red-100",
    quiet: "text-[var(--ink-soft)] hover:text-[var(--ink)] hover:bg-stone-100",
  }[variant];
  if (href) {
    return (
      <a href={href} className={`${base} ${styles}`} title={title}>
        {children}
      </a>
    );
  }
  return (
    <button type={type} onClick={onClick} disabled={disabled} title={title} className={`${base} ${styles}`}>
      {children}
    </button>
  );
}

export function Empty({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="rounded-md border border-dashed border-[var(--line)] bg-white/60 px-6 py-8 text-center">
      <p className="font-semibold text-[var(--ink)]">{title}</p>
      <p className="mx-auto mt-1 max-w-prose text-sm text-[var(--ink-soft)]">{body}</p>
      {action && <div className="mt-4 flex justify-center gap-2">{action}</div>}
    </div>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-[var(--ink-soft)]">{label}</span>
      <div className="mt-1">{children}</div>
      {hint && <span className="mt-1 block text-xs text-[var(--ink-soft)]">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-blue-200";
