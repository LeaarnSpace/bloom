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
// "change" is the account page's change email flow (signed in).
export type PendingIntent = "signup" | "login" | "change";

// Providers sign in with an email address only. The shared parser also reads
// phone numbers, so this narrows it to the one kind the provider app sends.
export type EmailIdentifier = Identifier & { kind: "email" };

// Reads the email typed on log in, create account or the account page. A
// phone number is turned away with its own message, so someone who used to
// sign in with one knows what to do instead.
export function parseSignInEmail(raw: string, emptyMessage: string): { to: EmailIdentifier } | { error: string } {
  if (!raw) return { error: emptyMessage };
  const to = parseIdentifier(raw);
  if (to?.kind === "email") return { to: { kind: "email", value: to.value } };
  if (to) return { error: "Use your email address." };
  return { error: "Enter a valid email address." };
}

export interface PendingLogin {
  to: EmailIdentifier;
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
    // A code sent to a phone before sign-in went email-only is dropped, so the
    // person starts again with their email.
    if (
      to?.kind !== "email" ||
      typeof value.sentAt !== "number" ||
      !["signup", "login", "change"].includes(value.intent ?? "")
    )
      return null;
    return {
      to: { kind: "email", value: to.value },
      intent: value.intent as PendingIntent,
      sentAt: value.sentAt,
      attempts: Number(value.attempts) || 0,
    };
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
