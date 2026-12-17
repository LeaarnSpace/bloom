import { createHash, randomBytes, randomInt } from "node:crypto";
import {
  CODE_DAY_MS,
  MAX_ATTEMPTS,
  MAX_CODES_PER_DAY,
  RESEND_COOLDOWN_MS,
  SIGN_IN_FAILURE_WINDOW_MS,
  SIGN_IN_LOCKOUT_MS,
  SESSION_TTL_MS,
  SIGN_IN_CODE_TTL_MS as CODE_TTL_MS,
  type AuthService,
  type CodeSender,
  type Identifier,
  type Session,
} from "@bloom/core";
import { createMemoryUserStore, toUser, type MemoryUser, type MemoryUserStore, type SeedUser } from "./users";

// One per identifier, like a login_codes row: the current code, plus the
// counters that outlive it (wrong guesses, lock, codes sent today). A right
// code removes the lot.
interface PendingCode {
  hash: string;
  expiresAt: number;
  sentAt: number;
  // Wrong guesses at this code.
  attempts: number;
  // Wrong guesses at any code since failedSince.
  failedAttempts: number;
  failedSince?: number;
  lockedUntil?: number;
  // Codes sent since dayStarted (a rolling 24 hours).
  dayCount: number;
  dayStarted: number;
}

const hash = (code: string) => createHash("sha256").update(code).digest("hex");
const key = (id: Identifier) => `${id.kind}:${id.value}`;

export interface MemoryAuthOptions {
  sender: CodeSender;
  // Emails / E.164 phone numbers that become admins on first sign-in.
  adminIdentifiers?: string[];
  // Accounts that exist from the start (demo data), e.g. linked to seed providers.
  seedUsers?: SeedUser[];
  // Shared with the account store (createMemoryServices passes one).
  store?: MemoryUserStore;
}

export function createMemoryAuth({
  sender,
  adminIdentifiers = [],
  seedUsers = [],
  store = createMemoryUserStore(seedUsers),
}: MemoryAuthOptions): AuthService {
  const codes = new Map<string, PendingCode>();
  const { users, sessions } = store;
  const byId = (id: string) => users.find((u) => u.userId === id);

  function findOrCreateUser(id: Identifier): MemoryUser {
    const existing = users.find((u) => u[id.kind] === id.value);
    if (existing) return existing;
    const user: MemoryUser = {
      userId: store.nextId(),
      [id.kind]: id.value,
      role: adminIdentifiers.includes(id.value) ? "admin" : "provider",
      riskStatus: "CLEAR",
      createdAt: new Date().toISOString(),
    };
    users.push(user);
    return user;
  }

  // Checks and consumes a code. Wrong guesses count towards the code's limit
  // and the identifier's; enough of those within the window lock it.
  function consumeCode(to: Identifier, code: string): boolean {
    const now = Date.now();
    const pending = codes.get(key(to));
    if (!pending || now > pending.expiresAt || pending.attempts >= MAX_ATTEMPTS) return false;
    if (pending.lockedUntil !== undefined && now < pending.lockedUntil) return false;
    pending.attempts++;
    if (pending.hash === hash(code.trim())) {
      codes.delete(key(to));
      return true;
    }
    const fresh = pending.failedSince === undefined || now - pending.failedSince >= SIGN_IN_FAILURE_WINDOW_MS;
    pending.failedAttempts = fresh ? 1 : pending.failedAttempts + 1;
    pending.failedSince = fresh ? now : pending.failedSince;
    if (pending.failedAttempts >= MAX_ATTEMPTS) {
      pending.lockedUntil = now + SIGN_IN_LOCKOUT_MS;
      pending.failedAttempts = 0;
      pending.failedSince = undefined;
    }
    return false;
  }

  return {
    async requestCode(to) {
      const now = Date.now();
      const pending = codes.get(key(to));
      const newDay = !pending || now - pending.dayStarted >= CODE_DAY_MS;
      if (
        pending &&
        ((pending.lockedUntil !== undefined && now < pending.lockedUntil) ||
          (!newDay && pending.dayCount >= MAX_CODES_PER_DAY))
      )
        return { ok: false, reason: "locked" };
      if (pending && now - pending.sentAt < RESEND_COOLDOWN_MS) return { ok: false, reason: "rate_limited" };
      const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
      codes.set(key(to), {
        failedAttempts: 0,
        ...pending,
        hash: hash(code),
        expiresAt: now + CODE_TTL_MS,
        sentAt: now,
        attempts: 0,
        dayCount: newDay ? 1 : pending.dayCount + 1,
        dayStarted: newDay ? now : pending.dayStarted,
      });
      await sender.send(to, code);
      return { ok: true };
    },

    async verifyCode(to, code) {
      if (!consumeCode(to, code)) return { ok: false, reason: "invalid_code" };

      const user = findOrCreateUser(to);
      if (!toUser(user)) return { ok: false, reason: "closed" };
      const session: Session = {
        token: randomBytes(32).toString("hex"),
        userId: user.userId,
        expiresAt: new Date(Date.now() + SESSION_TTL_MS).toISOString(),
      };
      sessions.set(session.token, session);
      return { ok: true, session };
    },

    async getUser(token) {
      const session = sessions.get(token);
      if (!session) return null;
      if (Date.parse(session.expiresAt) < Date.now()) {
        sessions.delete(token);
        return null;
      }
      const user = byId(session.userId);
      return user ? toUser(user) : null;
    },

    async signOut(token) {
      sessions.delete(token);
    },

    async linkProvider(userId, providerId) {
      const user = byId(userId);
      if (user) user.providerId = providerId;
    },

    async changeIdentifier(userId, to, code) {
      const user = byId(userId);
      if (!user || !consumeCode(to, code)) return { ok: false, reason: "invalid_code" };
      if (users.some((u) => u.userId !== userId && u[to.kind] === to.value)) return { ok: false, reason: "taken" };
      user[to.kind] = to.value;
      return { ok: true };
    },
  };
}
