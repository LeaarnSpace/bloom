import type { StaffDirectory, StaffMember } from "@bloom/core";

// Staff in memory: for local runs without a database, and for tests.
export function createMemoryStaffDirectory(seed: StaffMember[] = []): StaffDirectory {
  const members = new Map(seed.map((m) => [m.email, { ...m }]));
  return {
    async get(email) {
      const m = members.get(email);
      return m ? { ...m } : null;
    },
    async list() {
      return [...members.values()].sort((a, b) => b.firstSeenAt.localeCompare(a.firstSeenAt)).map((m) => ({ ...m }));
    },
    async recordSignIn({ email, name, at }) {
      const current = members.get(email);
      const next = current
        ? { ...current, name: name || current.name, lastSeenAt: at }
        : { email, name, role: null, firstSeenAt: at, lastSeenAt: at };
      members.set(email, next);
      return { ...next };
    },
    async setRole(email, role, by, at) {
      const current = members.get(email);
      if (!current) return null;
      const next = { ...current, role, roleSetBy: by, roleSetAt: at };
      members.set(email, next);
      return { ...next };
    },
  };
}
