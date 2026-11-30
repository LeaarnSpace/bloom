import type { ReactNode } from "react";
import s from "./Badge.module.css";

export type BadgeTone = "green" | "yellow" | "blue" | "purple" | "red" | "grey";

export function Badge({ tone = "grey", children }: { tone?: BadgeTone; children: ReactNode }) {
  return <span className={`${s.badge} ${s[tone]}`}>{children}</span>;
}

const REVIEW_STATUS: Record<string, { tone: BadgeTone; label: string }> = {
  pending: { tone: "yellow", label: "Pending review" },
  approved: { tone: "green", label: "Approved" },
  rejected: { tone: "red", label: "Rejected" },
  draft: { tone: "grey", label: "Draft" },
  removed: { tone: "grey", label: "Removed" },
  paused: { tone: "grey", label: "Paused" },
  resumed: { tone: "green", label: "Resumed" },
};

// Review status of a provider, listing or event. Always shows a word, never colour alone.
export function StatusBadge({ status }: { status: string }) {
  const look = REVIEW_STATUS[status] ?? { tone: "grey" as const, label: status };
  return <Badge tone={look.tone}>{look.label}</Badge>;
}
