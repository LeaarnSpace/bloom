import { drizzle } from "drizzle-orm/node-postgres";
import { describe, expect, it, vi } from "vitest";
import { createPostgresAdStats } from "./ads";
import type { Database } from "./client";
import { createPostgresListings } from "./listings";
import * as schema from "./schema";

// No database: a fake client records each query and answers with the given rows,
// so these check the SQL sent (one grouped query) and how rows are mapped.
function fakeDb(rows: unknown[][]) {
  const queries: { text: string; values: unknown[] }[] = [];
  const query = vi.fn(async (q: { text: string }, values: unknown[]) => {
    queries.push({ text: q.text, values });
    return { rows, rowCount: rows.length, fields: [], command: "SELECT" };
  });
  const db = drizzle({ client: { query } as never, schema }) as unknown as Database;
  return { db, queries };
}

describe("postgres batch reads", () => {
  it("sums each ad's counts within the dates in one grouped query", async () => {
    const { db, queries } = fakeDb([
      [7, 12, 3],
      [9, 4, 0],
    ]);
    const totals = await createPostgresAdStats(db).totalsByAd("2026-12-01", "2026-12-31");
    expect(totals).toEqual(
      new Map([
        ["7", { impressions: 12, clicks: 3 }],
        ["9", { impressions: 4, clicks: 0 }],
      ]),
    );
    expect(queries).toHaveLength(1);
    expect(queries[0]!.text).toMatch(
      /where \(("main"\.)?"ad_daily_stats"\."day" >= \$1 and ("main"\.)?"ad_daily_stats"\."day" <= \$2\)/,
    );
    expect(queries[0]!.text).toMatch(/group by ("main"\.)?"ad_daily_stats"\."ad_id"$/);
    expect(queries[0]!.values).toEqual(["2026-12-01", "2026-12-31"]);
  });

  it("counts each provider's listings in one grouped query, leaving out deactivated providers", async () => {
    const { db, queries } = fakeDb([
      ["p1", 2],
      ["p2", 5],
    ]);
    const counts = await createPostgresListings(db).countByProvider();
    expect(counts).toEqual(
      new Map([
        ["p1", 2],
        ["p2", 5],
      ]),
    );
    expect(queries).toHaveLength(1);
    expect(queries[0]!.text).toContain("count(*)::int");
    expect(queries[0]!.text).toContain('"deleted_at" is not null');
    expect(queries[0]!.text).toMatch(/group by ("main"\.)?"listings"\."provider_id"$/);
  });
});
