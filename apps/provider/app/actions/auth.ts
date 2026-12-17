"use server";

import { redirect } from "next/navigation";
import { closedAccountMessage, formText as text, type FormState } from "@bloom/core";
import {
  clearPending,
  parseSignInEmail,
  readPending,
  readVerifyForm,
  SEND_CODE_MESSAGES,
  sendPendingCode,
  wrongCode,
  type PendingIntent,
  type VerifyState,
} from "@/lib/pending-login";
import { endSession, homePathFor, providerOf, startSession } from "@/lib/session";
import { CONTACT_EMAIL } from "@/lib/site";
import { services } from "@/services";

// "Send code" on create account and log in. Both flows are the same
// passwordless sign-in; the intent only changes the copy on the next page.
export async function requestSignInCode(
  intent: "signup" | "login",
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const raw = text(form, "identifier");
  const parsed = parseSignInEmail(raw, "Enter your email address.");
  if ("error" in parsed) return { errors: { identifier: parsed.error }, values: { identifier: raw } };
  const sent = await sendPendingCode(parsed.to, intent);
  if (sent !== "sent") return { message: SEND_CODE_MESSAGES[sent], values: { identifier: raw } };
  redirect("/verify");
}

// One action for the verify card: the submit button verifies, the "Resend
// code" buttons send a new code (name="intent" value="resend").
export async function verifySignInCode(_prev: VerifyState, form: FormData): Promise<VerifyState> {
  const pending = await readPending();
  if (!pending || pending.intent === "change") redirect("/login");

  const read = await readVerifyForm(pending, form);
  if ("state" in read) return read.state;

  const result = await services.auth.verifyCode(pending.to, read.code);
  if (!result.ok && result.reason === "closed")
    return { error: "closed", message: closedAccountMessage(CONTACT_EMAIL), sentAt: pending.sentAt };
  if (!result.ok) return wrongCode(pending);

  await startSession(result.session.token);
  await clearPending();
  // Read by token: the session was only just started.
  const user = await services.auth.getUser(result.session.token);
  redirect(homePathFor(await providerOf(user)));
}

export async function signOut() {
  await endSession();
  redirect("/login");
}

export async function startOver(intent: PendingIntent) {
  await clearPending();
  redirect(intent === "login" ? "/login" : "/signup");
}
