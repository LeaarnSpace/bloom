import type { ReviewDecision } from "./domain";

// Audit trail of back-office decisions: who approved or rejected what, and when.
// Kept apart from Provider/Listing so the subject records only hold their
// current status, and the history can grow without touching them.

export type ReviewSubject = "provider" | "listing" | "event" | "ad";

// Events can also be taken off the site ("removed"); ads paused and resumed.
export interface ReviewEntry extends Omit<ReviewDecision, "status"> {
  status: ReviewDecision["status"] | "removed" | "paused" | "resumed";
  subject: ReviewSubject;
  subjectId: string;
  reviewerId: string;
  // Shown in the history; the reviewer's email or phone at the time.
  reviewerLabel: string;
  // UTC instant (ISO 8601 with "Z").
  at: string;
}

export interface ReviewLog {
  record(entry: ReviewEntry): Promise<void>;
  // Newest first.
  history(subject: ReviewSubject, subjectId: string): Promise<ReviewEntry[]>;
}
