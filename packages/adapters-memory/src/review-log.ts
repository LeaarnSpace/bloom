import type { ReviewEntry, ReviewLog } from "@bloom/core";

export function createMemoryReviewLog(entries: ReviewEntry[] = []): ReviewLog {
  return {
    async record(entry) {
      entries.push(entry);
    },
    async history(subject, subjectId) {
      return entries
        .filter((e) => e.subject === subject && e.subjectId === subjectId)
        .sort((a, b) => b.at.localeCompare(a.at));
    },
  };
}
