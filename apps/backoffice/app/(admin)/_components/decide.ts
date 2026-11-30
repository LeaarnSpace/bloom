import type { ReviewEntry, ReviewSubject } from "@bloom/core";
import { type Admin, adminLabel } from "@/lib/auth";
import { services } from "@/services";

// Records a decision in the audit trail. Called by the review actions after
// the repository accepted it.
export async function logDecision(
  reviewer: Admin,
  subject: ReviewSubject,
  subjectId: string,
  decision: Pick<ReviewEntry, "status" | "note">,
) {
  await services.reviewLog.record({
    ...decision,
    subject,
    subjectId,
    reviewerId: reviewer.id,
    reviewerLabel: adminLabel(reviewer),
    at: new Date().toISOString(),
  });
}
