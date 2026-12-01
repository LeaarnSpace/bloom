import type { ReviewEntry } from "@bloom/core";
import type { FormState } from "@/lib/form";
import { formatDateTime } from "@/lib/format";
import { Card, CardHeader, StatusBadge } from "@/ui";
import { ReviewForm } from "./ReviewForm";
import s from "./review.module.css";

// Side panel on provider and listing detail pages: current status and note,
// the decision form, and who decided what before.
export function ReviewPanel({
  status,
  note,
  history,
  action,
  subjectLabel,
  noteHint,
  blockedReason,
}: {
  status: string;
  note?: string;
  history: ReviewEntry[];
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  subjectLabel: string;
  noteHint?: string;
  // Shown instead of the form when no decision can be made yet.
  blockedReason?: string;
}) {
  return (
    <>
      <Card aria-labelledby="review-title">
        <CardHeader id="review-title" eyebrow="Review" title="Decision" />
        <div className={s.current}>
          <p>
            Current status: <StatusBadge status={status} />
          </p>
          {note && <p className={s.muted}>Last note: {note}</p>}
        </div>
        {blockedReason ? (
          <p className={s.muted}>{blockedReason}</p>
        ) : (
          <ReviewForm action={action} subjectLabel={subjectLabel} noteHint={noteHint} status={status} />
        )}
      </Card>
      <Card aria-labelledby="history-title">
        <CardHeader id="history-title" eyebrow="History" title="Past decisions" />
        {history.length === 0 ? (
          <p className={s.muted}>No decisions recorded in the back office yet.</p>
        ) : (
          <ol className={s.history}>
            {history.map((entry) => (
              <li key={`${entry.at}-${entry.status}`}>
                <span>
                  <StatusBadge status={entry.status} /> by {entry.reviewerLabel}
                </span>
                <span className={s.muted}>{formatDateTime(entry.at)}</span>
                {entry.note && <span>“{entry.note}”</span>}
              </li>
            ))}
          </ol>
        )}
      </Card>
    </>
  );
}
