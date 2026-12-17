import { describe, expect, it } from "vitest";
import { createDatabase } from "./client";
import { createPostgresEvents } from "./events";

// Read-only checks against the locally seeded events (`pnpm db:seed`).
// Disabled like the other database tests (user request, 2026-11-12: no tests
// run against any database). To run them, change describe.skip to describe and
// set DATABASE_POOLED_URL to the seeded local database.
const url = process.env.DATABASE_POOLED_URL;

describe.skip("postgres events", () => {
  it("gives an event's next weekly dates", async () => {
    const { db, close } = createDatabase(url!);
    try {
      const events = createPostgresEvents(db);
      const detail = await events.getBySlug("little-splash-saturdays", "2026-12-01", 3);
      expect(detail?.dates).toEqual(["2026-12-05", "2026-12-12", "2026-12-19"]);
      expect(detail?.event.startTime).toBe("09:00");
    } finally {
      await close();
    }
  });
});
