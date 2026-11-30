import { describe, expect, it } from "vitest";
import { createDatabase } from "./client";
import { createPostgresEvents } from "./events";

// Read-only checks against the locally seeded events (`pnpm db:seed`).
// Disabled like the other database tests (user request, 2026-11-12: no tests
// run against any database). To run them, change describe.skip to describe and
// set DATABASE_POOLED_URL to the seeded local database.
const url = process.env.DATABASE_POOLED_URL;

describe.skip("postgres events search", () => {
  it("lists a weekly event once per week in the range, in date order", async () => {
    const { db, close } = createDatabase(url!);
    try {
      const events = createPostgresEvents(db);
      const { occurrences, total } = await events.search({
        from: "2026-12-01",
        to: "2026-12-14",
        text: "Little Splash",
      });
      expect(occurrences.map((o) => o.date)).toEqual(["2026-12-05", "2026-12-12"]);
      expect(total).toBe(2);
      expect(occurrences[0]!.event.startTime).toBe("09:00");

      const young = await events.search({ from: "2026-12-01", to: "2026-12-07", ageBands: ["5-6"], areas: ["Yaba"] });
      expect(young.occurrences.every((o) => o.event.ageMin <= 6 && o.event.area === "Yaba")).toBe(true);
      expect(young.total).toBeGreaterThan(0);

      const free = await events.search({ from: "2026-12-01", to: "2026-12-07", priceMax: 0 });
      expect(free.occurrences.map((o) => o.event.title).sort()).toEqual(["Family Nature Walk", "Story Time and Craft"]);

      const detail = await events.getBySlug("little-splash-saturdays", "2026-12-01", 3);
      expect(detail?.dates).toEqual(["2026-12-05", "2026-12-12", "2026-12-19"]);
    } finally {
      await close();
    }
  });
});
