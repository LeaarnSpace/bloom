import type { WaitlistRepository, WaitlistSignup } from "@bloom/core";

export function createMemoryWaitlist(): WaitlistRepository & { all(): WaitlistSignup[] } {
  const byKey = new Map<string, WaitlistSignup>();
  return {
    async add(signup) {
      // Keep the first sign-up to each list; a repeat is silently accepted.
      const key = `${signup.list} ${signup.email}`;
      if (!byKey.has(key)) byKey.set(key, signup);
    },
    all: () => [...byKey.values()],
  };
}
