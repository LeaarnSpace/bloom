import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CODE_DAY_MS,
  MAX_ATTEMPTS,
  MAX_CODES_PER_DAY,
  RESEND_COOLDOWN_MS,
  SIGN_IN_LOCKOUT_MS,
  type Identifier,
} from "@bloom/core";
import { createMemoryAuth } from "./auth";

const to: Identifier = { kind: "email", value: "parent@example.com" };

function setup() {
  const sent: string[] = [];
  const auth = createMemoryAuth({ sender: { send: async (_to, code) => void sent.push(code) } });
  const last = () => sent.at(-1)!;
  // A code that isn't the one sent.
  const wrong = () => (last() === "000000" ? "111111" : "000000");
  // A fresh code, past the resend cooldown.
  async function newCode() {
    vi.advanceTimersByTime(RESEND_COOLDOWN_MS);
    return auth.requestCode(to);
  }
  return { auth, sent, last, wrong, newCode };
}

describe("memory auth limits", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-17T09:00:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("keeps wrong guesses across new codes and locks the address", async () => {
    const { auth, last, wrong, newCode } = setup();
    expect(await auth.requestCode(to)).toEqual({ ok: true });
    for (let i = 0; i < MAX_ATTEMPTS - 1; i++) {
      // A new code every guess used to reset the count.
      expect((await auth.verifyCode(to, wrong())).ok).toBe(false);
      expect(await newCode()).toEqual({ ok: true });
    }
    expect((await auth.verifyCode(to, wrong())).ok).toBe(false);

    // Locked: no new code, and even the right one fails.
    expect(await newCode()).toEqual({ ok: false, reason: "locked" });
    expect(await auth.verifyCode(to, last())).toEqual({ ok: false, reason: "invalid_code" });

    // After the lock, a new code works.
    vi.advanceTimersByTime(SIGN_IN_LOCKOUT_MS);
    expect(await auth.requestCode(to)).toEqual({ ok: true });
    expect((await auth.verifyCode(to, last())).ok).toBe(true);
  });

  it("clears the count on a right code", async () => {
    const { auth, last, wrong, newCode } = setup();
    await auth.requestCode(to);
    for (let i = 0; i < MAX_ATTEMPTS - 1; i++) await auth.verifyCode(to, wrong());
    expect((await auth.verifyCode(to, last())).ok).toBe(true);
    await newCode();
    for (let i = 0; i < MAX_ATTEMPTS - 1; i++) await auth.verifyCode(to, wrong());
    expect((await auth.verifyCode(to, last())).ok).toBe(true);
  });

  it("sends at most so many codes a day", async () => {
    const { auth, sent, newCode } = setup();
    for (let i = 0; i < MAX_CODES_PER_DAY; i++) expect(await newCode()).toEqual({ ok: true });
    expect(await newCode()).toEqual({ ok: false, reason: "locked" });
    expect(sent).toHaveLength(MAX_CODES_PER_DAY);
    vi.advanceTimersByTime(CODE_DAY_MS);
    expect(await auth.requestCode(to)).toEqual({ ok: true });
  });

  it("limits each address on its own", async () => {
    const { auth, wrong } = setup();
    await auth.requestCode(to);
    for (let i = 0; i < MAX_ATTEMPTS; i++) await auth.verifyCode(to, wrong());
    expect(await auth.requestCode({ kind: "email", value: "other@example.com" })).toEqual({ ok: true });
  });
});
