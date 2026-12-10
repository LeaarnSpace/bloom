import {
  canSignIn,
  DEFAULT_RETENTION_DAYS,
  isDueForAnonymising,
  type AccountChanges,
  type AccountStore,
} from "@bloom/core";
import { toAccount, type MemoryUser, type MemoryUserStore } from "./users";

// Account deactivation, risk status and the retention setting in memory, on
// the same users the memory auth service signs in.
export function createMemoryAccounts(store: MemoryUserStore, retentionDays = DEFAULT_RETENTION_DAYS): AccountStore {
  const { users, riskLog } = store;
  let days = retentionDays;
  let nextLogId = riskLog.length + 1;
  const byId = (id: string) => users.find((u) => u.userId === id);

  function apply(user: MemoryUser, changes: AccountChanges) {
    for (const [key, value] of Object.entries(changes) as [keyof AccountChanges, unknown][]) {
      if (value === null) delete user[key];
      else if (value !== undefined) Object.assign(user, { [key]: value });
    }
  }

  return {
    async get(userId) {
      const user = byId(userId);
      return user ? toAccount(user) : null;
    },
    async listForProvider(providerId) {
      return users.filter((u) => u.providerId === providerId).map(toAccount);
    },
    async findByEmail(email) {
      const user = users.find((u) => u.email === email);
      return user ? toAccount(user) : null;
    },
    async listDeactivated() {
      return users
        .filter((u) => u.deletedAt)
        .sort((a, b) => b.deletedAt!.localeCompare(a.deletedAt!))
        .map(toAccount);
    },
    async listFlagged() {
      return users.filter((u) => u.riskStatus !== "CLEAR").map(toAccount);
    },
    async update(userId, changes, log) {
      const user = byId(userId);
      if (!user) return null;
      if (changes.email && users.some((u) => u.userId !== userId && u.email === changes.email))
        throw new Error("That email is on another account.");
      const fromStatus = user.riskStatus;
      apply(user, changes);
      riskLog.push({
        id: `r${nextLogId++}`,
        userId,
        fromStatus,
        toStatus: user.riskStatus,
        note: log.note,
        changedBy: log.changedBy,
        changedAt: log.at,
      });
      if (!canSignIn(user)) store.endSessions(userId);
      return toAccount(user);
    },
    async riskLog(userIds) {
      return riskLog
        .filter((e) => userIds.includes(e.userId))
        .sort((a, b) => b.changedAt.localeCompare(a.changedAt) || b.id.localeCompare(a.id, "en", { numeric: true }))
        .map((e) => ({ ...e }));
    },
    async dueForAnonymising(deletedBefore) {
      return users.filter((u) => isDueForAnonymising(u, deletedBefore)).map(toAccount);
    },
    async retentionDays() {
      return days;
    },
    async setRetentionDays(value) {
      days = value;
    },
  };
}
