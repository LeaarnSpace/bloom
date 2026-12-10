import { createHash, randomBytes, randomInt } from "node:crypto";
import { SIGN_IN_CODE_MINUTES, type AuthService, type CodeSender, type Identifier, type Session } from "@bloom/core";
import { createMemoryUserStore, toUser, type MemoryUser, type MemoryUserStore, type SeedUser } from "./users";

const CODE_TTL_MS = SIGN_IN_CODE_MINUTES * 60 * 1000;
const RESEND_COOLDOWN_MS = 30 * 1000;
const MAX_ATTEMPTS = 5;
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

interface PendingCode {
  hash: string;
  expiresAt: number;
  sentAt: number;
  attempts: number;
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

  // Checks and consumes a code. Wrong guesses count towards the attempt limit.
  function consumeCode(to: Identifier, code: string): boolean {
    const pending = codes.get(key(to));
    if (!pending || Date.now() > pending.expiresAt || pending.attempts >= MAX_ATTEMPTS) return false;
    pending.attempts++;
    if (pending.hash !== hash(code.trim())) return false;
    codes.delete(key(to));
    return true;
  }

  return {
    async requestCode(to) {
      const now = Date.now();
      const pending = codes.get(key(to));
      if (pending && now - pending.sentAt < RESEND_COOLDOWN_MS) return { ok: false, reason: "rate_limited" };
      const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
      codes.set(key(to), { hash: hash(code), expiresAt: now + CODE_TTL_MS, sentAt: now, attempts: 0 });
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
