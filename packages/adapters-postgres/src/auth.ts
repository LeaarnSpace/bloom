import { createHash, randomBytes, randomInt, randomUUID } from "node:crypto";
import { and, eq, gt, isNull, lt, lte, ne, or, sql } from "drizzle-orm";
import {
  CODE_DAY_MS,
  MAX_ATTEMPTS,
  MAX_CODES_PER_DAY,
  RESEND_COOLDOWN_MS,
  SIGN_IN_FAILURE_WINDOW_MS,
  SIGN_IN_LOCKOUT_MS,
  SESSION_TTL_MS,
  SIGN_IN_CODE_TTL_MS as CODE_TTL_MS,
  canSignIn,
  type AuthService,
  type CodeSender,
  type Identifier,
  type Session,
  type User,
} from "@bloom/core";
import type { Database } from "./client";
import { loginCodes, sessions, users } from "./schema";

// Same rules as the memory store (adapters-memory/src/auth.ts); the limits live in core auth.ts.

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
const keyOf = (id: Identifier) => `${id.kind}:${id.value}`;

type UserRow = typeof users.$inferSelect;
const toUser = (r: UserRow): User => ({
  id: r.id,
  ...(r.email && { email: r.email }),
  ...(r.phone && { phone: r.phone }),
  role: r.role as User["role"],
  ...(r.providerId && { providerId: r.providerId }),
  riskStatus: r.riskStatus as User["riskStatus"],
});

// Deactivated and fraud-suspected accounts can't sign in (core canSignIn).
const signsIn = (r: UserRow) =>
  canSignIn({ riskStatus: r.riskStatus as User["riskStatus"], deletedAt: r.deletedAt?.toISOString() });

export interface PostgresAuthOptions {
  sender: CodeSender;
  // Emails / E.164 phone numbers that become admins on first sign-in.
  adminIdentifiers?: string[];
}

export function createPostgresAuth(db: Database, { sender, adminIdentifiers = [] }: PostgresAuthOptions): AuthService {
  const column = (kind: Identifier["kind"]) => (kind === "email" ? users.email : users.phone);

  const notLocked = (now: Date) => or(isNull(loginCodes.lockedUntil), lte(loginCodes.lockedUntil, now));

  // Checks and uses up a code in one statement, so two guesses at once can't
  // both get through. A wrong guess counts towards the code's limit and the
  // identifier's; enough of those within the window lock it (core auth.ts).
  async function consumeCode(to: Identifier, code: string): Promise<boolean> {
    const id = keyOf(to);
    const now = new Date();
    const [counted] = await db
      .update(loginCodes)
      .set({ attempts: sql`${loginCodes.attempts} + 1` })
      .where(
        and(
          eq(loginCodes.identifier, id),
          gt(loginCodes.expiresAt, now),
          lt(loginCodes.attempts, MAX_ATTEMPTS),
          notLocked(now),
        ),
      )
      .returning({ codeHash: loginCodes.codeHash });
    if (!counted) return false;
    if (counted.codeHash !== sha256(code.trim())) {
      await recordFailure(id, now);
      return false;
    }
    // A right code clears the counters with it.
    const used = await db.delete(loginCodes).where(eq(loginCodes.identifier, id)).returning();
    return used.length === 1;
  }

  // One more wrong guess in the window (a new window if the last has passed);
  // the one that reaches MAX_ATTEMPTS locks the identifier and starts afresh.
  async function recordFailure(id: string, now: Date) {
    const windowStart = new Date(now.getTime() - SIGN_IN_FAILURE_WINDOW_MS);
    const fresh = sql`(${loginCodes.failedSince} is null or ${loginCodes.failedSince} <= ${windowStart})`;
    const failures = sql`(case when ${fresh} then 1 else ${loginCodes.failedAttempts} + 1 end)`;
    const locks = sql`${failures} >= ${MAX_ATTEMPTS}`;
    await db
      .update(loginCodes)
      .set({
        failedAttempts: sql`case when ${locks} then 0 else ${failures} end`,
        failedSince: sql`case when ${locks} then null when ${fresh} then ${now} else ${loginCodes.failedSince} end`,
        lockedUntil: sql`case when ${locks} then ${new Date(now.getTime() + SIGN_IN_LOCKOUT_MS)} else ${loginCodes.lockedUntil} end`,
      })
      .where(eq(loginCodes.identifier, id));
  }

  async function findOrCreateUser(to: Identifier): Promise<UserRow> {
    const [existing] = await db
      .select()
      .from(users)
      .where(eq(column(to.kind), to.value));
    if (existing) return existing;
    const [created] = await db
      .insert(users)
      .values({
        id: randomUUID(),
        [to.kind]: to.value,
        role: adminIdentifiers.includes(to.value) ? "admin" : "provider",
      })
      .onConflictDoNothing()
      .returning();
    if (created) return created;
    // Created at the same moment by another request.
    const [raced] = await db
      .select()
      .from(users)
      .where(eq(column(to.kind), to.value));
    return raced!;
  }

  return {
    async requestCode(to) {
      const now = new Date();
      const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
      const dayStart = new Date(now.getTime() - CODE_DAY_MS);
      const newDay = sql`${loginCodes.dayStarted} <= ${dayStart}`;
      // One row per identifier; a new code replaces the old one unless the
      // last was sent within the cooldown, the identifier is locked, or it has
      // had its codes for the day. The wrong-guess counters carry over.
      const [stored] = await db
        .insert(loginCodes)
        .values({
          identifier: keyOf(to),
          codeHash: sha256(code),
          expiresAt: new Date(now.getTime() + CODE_TTL_MS),
          sentAt: now,
          attempts: 0,
          dayCount: 1,
          dayStarted: now,
        })
        .onConflictDoUpdate({
          target: loginCodes.identifier,
          set: {
            codeHash: sql`excluded.code_hash`,
            expiresAt: sql`excluded.expires_at`,
            sentAt: sql`excluded.sent_at`,
            attempts: 0,
            dayCount: sql`case when ${newDay} then 1 else ${loginCodes.dayCount} + 1 end`,
            dayStarted: sql`case when ${newDay} then excluded.day_started else ${loginCodes.dayStarted} end`,
          },
          setWhere: and(
            lt(loginCodes.sentAt, new Date(now.getTime() - RESEND_COOLDOWN_MS)),
            notLocked(now),
            or(newDay, lt(loginCodes.dayCount, MAX_CODES_PER_DAY)),
          ),
        })
        .returning({ identifier: loginCodes.identifier });
      if (!stored) {
        const [row] = await db
          .select({
            lockedUntil: loginCodes.lockedUntil,
            dayCount: loginCodes.dayCount,
            dayStarted: loginCodes.dayStarted,
          })
          .from(loginCodes)
          .where(eq(loginCodes.identifier, keyOf(to)));
        const locked =
          (row?.lockedUntil && row.lockedUntil > now) ||
          (row && row.dayStarted > dayStart && row.dayCount >= MAX_CODES_PER_DAY);
        return { ok: false, reason: locked ? "locked" : "rate_limited" };
      }
      await sender.send(to, code);
      return { ok: true };
    },

    async verifyCode(to, code) {
      if (!(await consumeCode(to, code))) return { ok: false, reason: "invalid_code" };
      const user = await findOrCreateUser(to);
      if (!signsIn(user)) return { ok: false, reason: "closed" };
      const session: Session = {
        token: randomBytes(32).toString("hex"),
        userId: user.id,
        expiresAt: new Date(Date.now() + SESSION_TTL_MS).toISOString(),
      };
      await db.insert(sessions).values({
        tokenHash: sha256(session.token),
        userId: user.id,
        expiresAt: new Date(session.expiresAt),
      });
      return { ok: true, session };
    },

    async getUser(token) {
      const [row] = await db
        .select({ user: users, expiresAt: sessions.expiresAt })
        .from(sessions)
        .innerJoin(users, eq(users.id, sessions.userId))
        .where(eq(sessions.tokenHash, sha256(token)));
      if (!row) return null;
      if (row.expiresAt < new Date()) {
        await db.delete(sessions).where(eq(sessions.tokenHash, sha256(token)));
        return null;
      }
      return signsIn(row.user) ? toUser(row.user) : null;
    },

    async signOut(token) {
      await db.delete(sessions).where(eq(sessions.tokenHash, sha256(token)));
    },

    async linkProvider(userId, providerId) {
      await db.update(users).set({ providerId }).where(eq(users.id, userId));
    },

    async changeIdentifier(userId, to, code) {
      const [user] = await db.select({ id: users.id }).from(users).where(eq(users.id, userId));
      if (!user || !(await consumeCode(to, code))) return { ok: false, reason: "invalid_code" };
      const [taken] = await db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(column(to.kind), to.value), ne(users.id, userId)));
      if (taken) return { ok: false, reason: "taken" };
      try {
        await db
          .update(users)
          .set({ [to.kind]: to.value })
          .where(eq(users.id, userId));
      } catch (error) {
        // Taken by someone else in the meantime (unique_violation).
        if ((error as { code?: string }).code === "23505") return { ok: false, reason: "taken" };
        throw error;
      }
      return { ok: true };
    },
  };
}
