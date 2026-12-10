import { canSignIn, isHiddenFromSite, type Account, type RiskLogEntry, type Session, type User } from "@bloom/core";

// Sign-in accounts in process memory, shared by the memory auth service and
// account store (and read by providers and listings for what's public).

export interface MemoryUser extends Account {
  role: User["role"];
}

/** A seed account: who it is, plus any deactivation or risk fields. */
export type SeedUser = Omit<User, "id" | "role" | "riskStatus"> &
  Partial<Omit<Account, "userId" | "email" | "phone" | "providerId">>;

export interface MemoryUserStore {
  users: MemoryUser[];
  sessions: Map<string, Session>;
  riskLog: RiskLogEntry[];
  /** A new user id; ids keep counting so one is never reused. */
  nextId(): string;
  endSessions(userId: string): void;
  /** Any of the provider's accounts is hidden from the site (core isHiddenFromSite). */
  hidesProvider(providerId: string): boolean;
}

export function createMemoryUserStore(seed: SeedUser[] = [], riskLog: RiskLogEntry[] = []): MemoryUserStore {
  const users: MemoryUser[] = seed.map((u, i) => ({
    riskStatus: "CLEAR",
    createdAt: "2026-11-01T09:00:00Z",
    ...u,
    userId: `u${i + 1}`,
    role: "provider",
  }));
  let next = users.length + 1;
  const sessions = new Map<string, Session>();
  return {
    users,
    sessions,
    riskLog: [...riskLog],
    nextId: () => `u${next++}`,
    endSessions(userId) {
      for (const [token, session] of sessions) if (session.userId === userId) sessions.delete(token);
    },
    hidesProvider: (providerId) => users.some((u) => u.providerId === providerId && isHiddenFromSite(u)),
  };
}

/** What the auth port hands out, or null for accounts that can't sign in. */
export const toUser = (u: MemoryUser): User | null =>
  canSignIn(u)
    ? {
        id: u.userId,
        role: u.role,
        riskStatus: u.riskStatus,
        ...(u.email && { email: u.email }),
        ...(u.phone && { phone: u.phone }),
        ...(u.providerId && { providerId: u.providerId }),
      }
    : null;

/** A copy of the account fields (no role). */
export const toAccount = ({ role: _r, ...account }: MemoryUser): Account => ({ ...account });
