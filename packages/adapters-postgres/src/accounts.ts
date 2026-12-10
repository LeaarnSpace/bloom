import {
  canSignIn,
  DEFAULT_RETENTION_DAYS,
  RETENTION_SETTING,
  type Account,
  type AccountChanges,
  type AccountStore,
  type RiskLogEntry,
  type RiskStatus,
} from "@bloom/core";
import { and, desc, eq, inArray, isNotNull, isNull, lt, ne, sql } from "drizzle-orm";
import type { Database } from "./client";
import { appSettings, sessions, userRiskLog, users } from "./schema";

type Row = typeof users.$inferSelect;

const iso = (d: Date | null) => d?.toISOString() ?? undefined;

const toAccount = (r: Row): Account => ({
  userId: r.id,
  email: r.email ?? undefined,
  phone: r.phone ?? undefined,
  providerId: r.providerId ?? undefined,
  riskStatus: r.riskStatus as RiskStatus,
  deletedAt: iso(r.deletedAt),
  deletedBy: r.deletedBy ?? undefined,
  deletionReason: r.deletionReason ?? undefined,
  originalEmail: r.originalEmail ?? undefined,
  anonymisedAt: iso(r.anonymisedAt),
  createdAt: r.createdAt.toISOString(),
});

const toEntry = (r: typeof userRiskLog.$inferSelect): RiskLogEntry => ({
  id: String(r.id),
  userId: r.userId,
  fromStatus: r.fromStatus as RiskStatus,
  toStatus: r.toStatus as RiskStatus,
  note: r.note ?? undefined,
  changedBy: r.changedBy,
  changedAt: r.changedAt.toISOString(),
});

const date = (v: string | null | undefined) => (v === undefined ? undefined : v === null ? null : new Date(v));

// Same rules as the memory store (adapters-memory/src/accounts.ts).
export function createPostgresAccounts(db: Database): AccountStore {
  return {
    async get(userId) {
      const [row] = await db.select().from(users).where(eq(users.id, userId));
      return row ? toAccount(row) : null;
    },
    async listForProvider(providerId) {
      return (await db.select().from(users).where(eq(users.providerId, providerId))).map(toAccount);
    },
    async findByEmail(email) {
      const [row] = await db.select().from(users).where(eq(users.email, email));
      return row ? toAccount(row) : null;
    },
    async listDeactivated() {
      return (await db.select().from(users).where(isNotNull(users.deletedAt)).orderBy(desc(users.deletedAt))).map(
        toAccount,
      );
    },
    async listFlagged() {
      return (await db.select().from(users).where(ne(users.riskStatus, "CLEAR"))).map(toAccount);
    },
    async update(userId, changes: AccountChanges, log) {
      return db.transaction(async (tx) => {
        const [before] = await tx.select().from(users).where(eq(users.id, userId)).for("update");
        if (!before) return null;
        const [row] = await tx
          .update(users)
          .set({
            email: changes.email,
            phone: changes.phone,
            riskStatus: changes.riskStatus,
            deletedAt: date(changes.deletedAt),
            deletedBy: changes.deletedBy,
            deletionReason: changes.deletionReason,
            originalEmail: changes.originalEmail,
            anonymisedAt: date(changes.anonymisedAt),
          })
          .where(eq(users.id, userId))
          .returning();
        const account = toAccount(row!);
        await tx.insert(userRiskLog).values({
          userId,
          fromStatus: before.riskStatus,
          toStatus: account.riskStatus,
          note: log.note ?? null,
          changedBy: log.changedBy,
          changedAt: new Date(log.at),
        });
        if (!canSignIn(account)) await tx.delete(sessions).where(eq(sessions.userId, userId));
        return account;
      });
    },
    async riskLog(userIds) {
      if (!userIds.length) return [];
      return (
        await db
          .select()
          .from(userRiskLog)
          .where(inArray(userRiskLog.userId, userIds))
          .orderBy(desc(userRiskLog.changedAt), desc(userRiskLog.id))
      ).map(toEntry);
    },
    async dueForAnonymising(deletedBefore) {
      return (
        await db
          .select()
          .from(users)
          .where(
            and(
              lt(users.deletedAt, new Date(deletedBefore)),
              eq(users.riskStatus, "CLEAR"),
              isNull(users.anonymisedAt),
            ),
          )
      ).map(toAccount);
    },
    async retentionDays() {
      const [row] = await db.select().from(appSettings).where(eq(appSettings.key, RETENTION_SETTING));
      return typeof row?.value === "number" ? row.value : DEFAULT_RETENTION_DAYS;
    },
    async setRetentionDays(days, by) {
      await db
        .insert(appSettings)
        .values({ key: RETENTION_SETTING, value: days, updatedBy: by })
        .onConflictDoUpdate({ target: appSettings.key, set: { value: days, updatedBy: by, updatedAt: sql`now()` } });
    },
  };
}
