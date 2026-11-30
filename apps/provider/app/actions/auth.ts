"use server";

import { parseIdentifier } from "@bloom/core";
import { redirect } from "next/navigation";
import { text, type FormState } from "@/lib/forms";
import { clearPending, isExpired, readPending, writePending, type PendingIntent } from "@/lib/pending-login";
import { endSession, homePathFor, startSession } from "@/lib/session";
import { services } from "@/services";

const INVALID_IDENTIFIER = "Enter a valid email address or Nigerian mobile number.";

// "Send code" on create account and log in. Both flows are the same
// passwordless sign-in; the intent only changes the copy on the next page.
export async function requestSignInCode(
  intent: "signup" | "login",
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const raw = text(form, "identifier");
  const to = parseIdentifier(raw);
  if (!to)
    return {
      errors: { identifier: raw ? INVALID_IDENTIFIER : "Enter your email address or phone number." },
      values: { identifier: raw },
    };

  const result = await services.auth.requestCode(to);
  if (!result.ok) {
    // A code went out moments ago: carry on to the verify page if it was for
    // this person, otherwise ask them to wait.
    const pending = await readPending();
    if (pending?.to.value !== to.value) {
      return { message: "Please wait a few seconds before asking for another code.", values: { identifier: raw } };
    }
  } else {
    await writePending({ to, intent, sentAt: Date.now(), attempts: 0 });
  }
  redirect("/verify");
}

// "taken" only happens when changing sign-in details (account page).
export type VerifyError = "format" | "wrong" | "expired" | "rate" | "taken";

export interface VerifyState {
  error?: VerifyError;
  // When the latest code was sent, for the resend countdown.
  sentAt?: number;
}

// One action for the verify card: the submit button verifies, the "Resend
// code" buttons send a new code (name="intent" value="resend").
export async function verifySignInCode(_prev: VerifyState, form: FormData): Promise<VerifyState> {
  const pending = await readPending();
  if (!pending || pending.intent === "change") redirect("/login");

  if (text(form, "intent") === "resend") {
    const result = await services.auth.requestCode(pending.to);
    if (!result.ok) return { error: "rate", sentAt: pending.sentAt };
    const sentAt = Date.now();
    await writePending({ ...pending, sentAt, attempts: 0 });
    return { sentAt };
  }

  const code = text(form, "code").replace(/\s/g, "");
  if (!/^\d{6}$/.test(code)) return { error: "format", sentAt: pending.sentAt };
  if (isExpired(pending)) return { error: "expired", sentAt: pending.sentAt };

  const session = await services.auth.verifyCode(pending.to, code);
  if (!session) {
    const next = { ...pending, attempts: pending.attempts + 1 };
    await writePending(next);
    return { error: isExpired(next) ? "expired" : "wrong", sentAt: pending.sentAt };
  }

  await startSession(session.token);
  await clearPending();
  const user = await services.auth.getUser(session.token);
  const provider = user?.providerId ? await services.providers.getById(user.providerId) : null;
  redirect(homePathFor(provider));
}

export async function signOut() {
  await endSession();
  redirect("/login");
}

export async function startOver(intent: PendingIntent) {
  await clearPending();
  redirect(intent === "login" ? "/login" : "/signup");
}
