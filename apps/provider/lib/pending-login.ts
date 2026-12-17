import { formText, MAX_ATTEMPTS, parseEmail, parsePhone, SIGN_IN_CODE_TTL_MS, type Identifier } from "@bloom/core";
import { cookies } from "next/headers";
import { services } from "@/services";

// Remembers who a code was sent to between "Send code" and "Verify", so the
// verify page can say where the code went and tell an expired code from a
// wrong one (the auth port answers both with null). Not a secret: the code
// itself is only ever checked by the auth service.
const COOKIE = "bloom-provider-pending";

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
  const email = parseEmail(raw);
  if (email) return { to: { kind: "email", value: email } };
  if (parsePhone(raw)) return { error: "Use your email address." };
  return { error: "Enter a valid email address." };
}

// "taken" only happens when changing sign-in details (account page); "closed"
// when the code was right but the account can't sign in.
export type VerifyError = "format" | "wrong" | "expired" | "rate" | "locked" | "taken" | "closed";

export interface VerifyState {
  error?: VerifyError;
  // The full message, for errors that carry one ("closed").
  message?: string;
  // When the latest code was sent, for the resend countdown.
  sentAt?: number;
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
    const email = typeof value.to?.value === "string" ? parseEmail(value.to.value) : null;
    // A code sent to a phone before sign-in went email-only is dropped, so the
    // person starts again with their email.
    if (!email || typeof value.sentAt !== "number" || !["signup", "login", "change"].includes(value.intent ?? ""))
      return null;
    return {
      to: { kind: "email", value: email },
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
    maxAge: SIGN_IN_CODE_TTL_MS / 1000,
  });
}

export async function clearPending() {
  (await cookies()).delete(COOKIE);
}

export function isExpired(pending: PendingLogin, now = Date.now()) {
  return now - pending.sentAt > SIGN_IN_CODE_TTL_MS || pending.attempts >= MAX_ATTEMPTS;
}

// What "Send code" tells the person when no code went out.
export const SEND_CODE_MESSAGES = {
  wait: "Please wait a few seconds before asking for another code.",
  locked: "Too many tries with this email. Try again later.",
} as const;

// "Send code" on log in, create account and the account page. "sent" carries
// on to the code page; so does a code that went out moments ago to the same
// person for the same flow. "wait" when it went to someone else (or, with
// `sameIntent`, for another flow); "locked" after too many wrong codes or
// once the day's codes are used up.
export async function sendPendingCode(
  to: EmailIdentifier,
  intent: PendingIntent,
  { sameIntent = false } = {},
): Promise<"sent" | keyof typeof SEND_CODE_MESSAGES> {
  const result = await services.auth.requestCode(to);
  if (result.ok) {
    await writePending({ to, intent, sentAt: Date.now(), attempts: 0 });
    return "sent";
  }
  if (result.reason === "locked") return "locked";
  const pending = await readPending();
  return pending?.to.value === to.value && (!sameIntent || pending.intent === intent) ? "sent" : "wait";
}

// The verify card's shared steps: "Resend code" (name="intent"
// value="resend"), then the code's format and expiry. Returns the state to
// show, or the code to check with the auth service.
export async function readVerifyForm(
  pending: PendingLogin,
  form: FormData,
): Promise<{ state: VerifyState } | { code: string }> {
  if (formText(form, "intent") === "resend") {
    const result = await services.auth.requestCode(pending.to);
    if (!result.ok) return { state: { error: result.reason === "locked" ? "locked" : "rate", sentAt: pending.sentAt } };
    const sentAt = Date.now();
    await writePending({ ...pending, sentAt, attempts: 0 });
    return { state: { sentAt } };
  }
  const code = formText(form, "code").replace(/\s/g, "");
  if (!/^\d{6}$/.test(code)) return { state: { error: "format", sentAt: pending.sentAt } };
  if (isExpired(pending)) return { state: { error: "expired", sentAt: pending.sentAt } };
  return { code };
}

// A wrong code counts as an attempt; too many and the code stops working.
export async function wrongCode(pending: PendingLogin): Promise<VerifyState> {
  const next = { ...pending, attempts: pending.attempts + 1 };
  await writePending(next);
  return { error: isExpired(next) ? "expired" : "wrong", sentAt: pending.sentAt };
}
