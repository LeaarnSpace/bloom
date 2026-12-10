import { createHash, randomBytes, randomInt, randomUUID } from "node:crypto";
import { and, eq, gt, lt, ne, sql } from "drizzle-orm";
import {
  SIGN_IN_CODE_MINUTES,
  canSignIn,
  type AuthService,
  type CodeSender,
  type Identifier,
  type Session,
  type User,
} from "@bloom/core";
import type { Database } from "./client";
import { loginCodes, sessions, users } from "./schema";

// Same rules as the memory store (adapters-memory/src/auth.ts).
const CODE_TTL_MS = SIGN_IN_CODE_MINUTES * 60 * 1000;
const RESEND_COOLDOWN_MS = 30 * 1000;
const MAX_ATTEMPTS = 5;
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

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

  // Checks and uses up a code in one statement, so two guesses at once can't
  // both get through. A wrong guess still counts towards the limit.
  async function consumeCode(to: Identifier, code: string): Promise<boolean> {
    const id = keyOf(to);
    const [counted] = await db
      .update(loginCodes)
      .set({ attempts: sql`${loginCodes.attempts} + 1` })
      .where(
        and(eq(loginCodes.identifier, id), gt(loginCodes.expiresAt, new Date()), lt(loginCodes.attempts, MAX_ATTEMPTS)),
      )
      .returning({ codeHash: loginCodes.codeHash });
    if (!counted || counted.codeHash !== sha256(code.trim())) return false;
    const used = await db.delete(loginCodes).where(eq(loginCodes.identifier, id)).returning();
    return used.length === 1;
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
      // One row per identifier; a new code replaces the old one unless the
      // last was sent within the cooldown.
      const [stored] = await db
        .insert(loginCodes)
        .values({
          identifier: keyOf(to),
          codeHash: sha256(code),
          expiresAt: new Date(now.getTime() + CODE_TTL_MS),
          sentAt: now,
          attempts: 0,
        })
        .onConflictDoUpdate({
          target: loginCodes.identifier,
          set: {
            codeHash: sql`excluded.code_hash`,
            expiresAt: sql`excluded.expires_at`,
            sentAt: sql`excluded.sent_at`,
            attempts: 0,
          },
          setWhere: lt(loginCodes.sentAt, new Date(now.getTime() - RESEND_COOLDOWN_MS)),
        })
        .returning({ identifier: loginCodes.identifier });
      if (!stored) return { ok: false, reason: "rate_limited" };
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
