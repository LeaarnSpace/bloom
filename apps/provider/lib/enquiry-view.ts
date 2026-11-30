import {
  AGE_BANDS,
  type Enquiry,
  type EnquiryStatus,
  type Lead,
  type LeadIntent,
  type TrialDetails,
} from "@bloom/core";
import { formatDay, formatDuration, formatTime, type PillTone } from "@bloom/app-ui";

// How enquiries and leads read in the provider app (439:9493, 852:17196).

export const ENQUIRY_STATUS: Record<EnquiryStatus, { label: string; tone: PillTone }> = {
  new: { label: "New", tone: "success" },
  awaiting_parent: { label: "Awaiting parent", tone: "warning" },
  trial_agreed: { label: "Trial agreed", tone: "selected" },
  closed: { label: "Closed", tone: "neutral" },
  inactive: { label: "Inactive", tone: "neutral" },
};

export const LEAD_INTENT: Record<LeadIntent, { label: string; tone: PillTone }> = {
  interested: { label: "Interested", tone: "success" },
  request_info: { label: "Request info", tone: "info" },
  book_trial: { label: "Book a trial", tone: "warning" },
  join_waitlist: { label: "Join waitlist", tone: "pro" },
};

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

export function ageBandLabel(id?: string): string {
  const band = AGE_BANDS.find((b) => b.id === id);
  return band ? `${band.min}–${band.max} years` : "";
}

function endTime(start: string, minutes: number): string {
  const [h = 0, m = 0] = start.split(":").map(Number);
  const t = Math.min(h * 60 + m + minutes, 23 * 60 + 59);
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}

// The chat message for a trial (439:9690 "What Adaeze will see").
export function trialMessage(
  t: Pick<TrialDetails, "date" | "startTime" | "durationMinutes" | "venue" | "whatToBring">,
): string {
  const time = `${formatTime(t.startTime).replace(/(am|pm)$/, "")} – ${formatTime(endTime(t.startTime, t.durationMinutes))}`;
  const bring = t.whatToBring.trim().replace(/\.$/, "");
  return `Trial confirmed for ${formatDay(t.date)}, ${time} at ${t.venue}.${bring ? ` What to bring: ${bring}.` : ""}`;
}

// Second line of an inbox row.
export function enquirySummary(e: Enquiry): string {
  const name = firstName(e.parent.name);
  if (e.status === "trial_agreed" && e.trial)
    return `Trial agreed for ${formatDay(e.trial.date)}, ${formatTime(e.trial.startTime, true)}`;
  if (e.status === "awaiting_parent") return `You replied  ·  waiting for ${name}`;
  if (e.status === "closed") return "Closed";
  if (e.status === "inactive") return "Left inactive";
  const last = [...e.messages].reverse().find((m) => m.from === "parent");
  if (!last) return "";
  const text = last.body.length > 70 ? `${last.body.slice(0, 68).trimEnd()}…` : last.body;
  return `“${text}”`;
}

// Median gap between a parent's message and the provider's next reply.
export function typicalReplyTime(enquiries: Enquiry[]): string {
  const gaps: number[] = [];
  for (const e of enquiries) {
    let waitingSince: number | null = null;
    for (const m of e.messages) {
      if (m.from === "parent") waitingSince ??= Date.parse(m.at);
      else if (waitingSince !== null) {
        gaps.push(Date.parse(m.at) - waitingSince);
        waitingSince = null;
      }
    }
  }
  if (!gaps.length) return "—";
  gaps.sort((a, b) => a - b);
  return formatDuration(gaps[Math.floor(gaps.length / 2)]!);
}

export function leadDetails(l: Lead): string {
  return [l.parent.area, ageBandLabel(l.parent.childAgeBand), l.parent.preferredDays].filter(Boolean).join("  ·  ");
}
