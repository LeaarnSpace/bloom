import { Pill, type PillTone } from "@bloom/app-ui";
import { RISK_LABELS, type RiskStatus } from "@bloom/core";
import type { ReactNode } from "react";

export type BadgeTone = "green" | "yellow" | "blue" | "purple" | "red" | "grey";

const TONE: Record<BadgeTone, PillTone> = {
  green: "success",
  yellow: "warning",
  blue: "info",
  purple: "pro",
  red: "danger-soft",
  grey: "neutral-soft",
};

// The shared Pill, compact, named by colour as the back-office pages use it.
export function Badge({ tone = "grey", children }: { tone?: BadgeTone; children: ReactNode }) {
  return (
    <Pill tone={TONE[tone]} density="compact">
      {children}
    </Pill>
  );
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

const RISK_TONE: Record<RiskStatus, BadgeTone> = {
  CLEAR: "green",
  UNDER_REVIEW: "yellow",
  RESTRICTED: "purple",
  SUSPECTED_FRAUD: "red",
  CONFIRMED_FRAUD: "red",
};

// An account's risk status (core account-rules), in words.
export function RiskBadge({ status }: { status: RiskStatus }) {
  return <Badge tone={RISK_TONE[status]}>{RISK_LABELS[status]}</Badge>;
}
