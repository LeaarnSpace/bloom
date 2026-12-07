import { byStateOrder, findArea, sortAreas, tidyAreaName, withArea, type Location, type Locations } from "@bloom/core";
import { eq, sql } from "drizzle-orm";
import type { Database, Executor } from "./client";
import { locations } from "./schema";

type Row = typeof locations.$inferSelect;

const toLocation = (row: Row): Location => ({ id: String(row.id), state: row.state, areas: sortAreas(row.areas) });

// One small table (a row per state with an event area), read whole. Each
// change locks the state's row while it works out the new list, so two staff
// adding areas at once can't drop each other's.
export function createPostgresLocations(db: Database): Locations {
  const ensure = async (tx: Executor, state: string): Promise<Row> => {
    await tx.insert(locations).values({ state }).onConflictDoNothing({ target: locations.state });
    const [row] = await tx.select().from(locations).where(eq(locations.state, state)).for("update");
    return row!;
  };
  const save = (tx: Executor, id: number, areas: string[]) =>
    tx
      .update(locations)
      .set({ areas, updatedAt: sql`now()` })
      .where(eq(locations.id, id));

  return {
    async all() {
      const rows = await db.select().from(locations);
      return rows.map(toLocation).sort((a, b) => byStateOrder(a.state, b.state));
    },
    async addState(state) {
      return db.transaction(async (tx) => toLocation(await ensure(tx, state)));
    },
    async addArea(state, area) {
      return db.transaction(async (tx) => {
        const row = await ensure(tx, state);
        const { areas, saved } = withArea(row.areas, area);
        if (areas.length !== row.areas.length) await save(tx, row.id, areas);
        return saved;
      });
    },
    async renameArea(state, from, to) {
      return db.transaction(async (tx) => {
        const [row] = await tx.select().from(locations).where(eq(locations.state, state)).for("update");
        const current = row && findArea(row.areas, from);
        if (!row || !current) return false;
        const others = row.areas.filter((a) => a !== current);
        await save(tx, row.id, withArea(others, tidyAreaName(to)).areas);
        return true;
      });
    },
    async removeArea(state, area) {
      await db.transaction(async (tx) => {
        const [row] = await tx.select().from(locations).where(eq(locations.state, state)).for("update");
        if (row)
          await save(
            tx,
            row.id,
            row.areas.filter((a) => a.toLowerCase() !== area.toLowerCase()),
          );
      });
    },
  };
}
