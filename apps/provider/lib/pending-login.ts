import { parseIdentifier, type Identifier } from "@bloom/core";
import { cookies } from "next/headers";

// Remembers who a code was sent to between "Send code" and "Verify", so the
// verify page can say where the code went and tell an expired code from a
// wrong one (the auth port answers both with null). Not a secret: the code
// itself is only ever checked by the auth service.
const COOKIE = "bloom-provider-pending";

// Mirrors the auth adapter's limits, for messages only.
export const CODE_TTL_MS = 10 * 60 * 1000;
export const RESEND_COOLDOWN_MS = 30 * 1000;
export const MAX_ATTEMPTS = 5;

// "signup" and "login" share one flow; the intent only changes the copy.
// "change" is the account page's change email/phone flow (signed in).
export type PendingIntent = "signup" | "login" | "change";

export interface PendingLogin {
  to: Identifier;
  intent: PendingIntent;
  sentAt: number;
  attempts: number;
}

export async function readPending(): Promise<PendingLogin | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<PendingLogin>;
    const to = typeof value.to?.value === "string" ? parseIdentifier(value.to.value) : null;
    if (!to || typeof value.sentAt !== "number" || !["signup", "login", "change"].includes(value.intent ?? ""))
      return null;
    return { to, intent: value.intent as PendingIntent, sentAt: value.sentAt, attempts: Number(value.attempts) || 0 };
  } catch {
    return null;
  }
}

export async function writePending(pending: PendingLogin) {
  (await cookies()).set(COOKIE, JSON.stringify(pending), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: CODE_TTL_MS / 1000,
  });
}

export async function clearPending() {
  (await cookies()).delete(COOKIE);
}

export function isExpired(pending: PendingLogin, now = Date.now()) {
  return now - pending.sentAt > CODE_TTL_MS || pending.attempts >= MAX_ATTEMPTS;
}
