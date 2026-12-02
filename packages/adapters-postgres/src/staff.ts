import { isStaffRole, type StaffDirectory, type StaffMember } from "@bloom/core";
import { desc, eq, sql } from "drizzle-orm";
import type { Executor } from "./client";
import { staffMembers } from "./schema";

type Row = typeof staffMembers.$inferSelect;

const toMember = (row: Row): StaffMember => ({
  email: row.email,
  name: row.name,
  role: isStaffRole(row.role) ? row.role : null,
  firstSeenAt: row.firstSeenAt.toISOString(),
  lastSeenAt: row.lastSeenAt.toISOString(),
  ...(row.roleSetBy && { roleSetBy: row.roleSetBy }),
  ...(row.roleSetAt && { roleSetAt: row.roleSetAt.toISOString() }),
});

export function createPostgresStaffDirectory(db: Executor): StaffDirectory {
  return {
    async get(email) {
      const [row] = await db.select().from(staffMembers).where(eq(staffMembers.email, email)).limit(1);
      return row ? toMember(row) : null;
    },
    async list() {
      const rows = await db.select().from(staffMembers).orderBy(desc(staffMembers.firstSeenAt));
      return rows.map(toMember);
    },
    async recordSignIn({ email, name, at }) {
      const when = new Date(at);
      const [row] = await db
        .insert(staffMembers)
        .values({ email, name, firstSeenAt: when, lastSeenAt: when })
        .onConflictDoUpdate({
          target: staffMembers.email,
          // Keep a known name if Google sends none.
          set: { name: sql`coalesce(nullif(${name}, ''), ${staffMembers.name})`, lastSeenAt: when },
        })
        .returning();
      return toMember(row!);
    },
    async setRole(email, role, by, at) {
      const [row] = await db
        .update(staffMembers)
        .set({ role, roleSetBy: by, roleSetAt: new Date(at) })
        .where(eq(staffMembers.email, email))
        .returning();
      return row ? toMember(row) : null;
    },
  };
}
