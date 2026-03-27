import type { ReactNode } from "react";

const map: Record<string, string> = {
  DRAFT: "bg-surface-muted text-ink-muted",
  SUBMITTED: "bg-accent/15 text-accent",
  UNDER_REVIEW: "bg-blue-500/15 text-blue-300",
  NEEDS_MORE_INFO: "bg-warn/15 text-warn",
  ESCALATED: "bg-orange-500/15 text-orange-300",
  RESOLVED: "bg-emerald-500/15 text-emerald-300",
  routine: "bg-surface-muted text-ink-muted",
  priority: "bg-warn/15 text-warn",
  urgent: "bg-red-500/20 text-red-300",
  low: "bg-surface-muted text-ink-muted",
  medium: "bg-warn/15 text-warn",
  high: "bg-red-500/20 text-red-300",
  unknown: "bg-surface-muted text-ink-faint",
};

export function Badge({ kind, children }: { kind: string; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
        map[kind] ?? "bg-surface-muted text-ink-muted"
      }`}
    >
      {children}
    </span>
  );
}
