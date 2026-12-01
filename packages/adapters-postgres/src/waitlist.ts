import type { WaitlistRepository } from "@bloom/core";
import type { Executor } from "./client";
import { waitlist } from "./schema";

export function createPostgresWaitlist(db: Executor): WaitlistRepository {
  return {
    async add({ email, list, designId, createdAt }) {
      // Keep the first sign-up to each list; a repeat is silently accepted (the
      // page never reveals whether an email was already on the list).
      await db
        .insert(waitlist)
        .values({ email, list, designId, createdAt: new Date(createdAt) })
        .onConflictDoNothing({ target: [waitlist.email, waitlist.list] });
    },
  };
}
