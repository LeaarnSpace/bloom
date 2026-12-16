"use server";

import {
  DELETION_REASON_MAX,
  SELF_DELETE_REASONS,
  deactivateAccount,
  formText as text,
  formValues,
  oneOf,
  selfDeletionReason,
  type FormState,
} from "@bloom/core";
import { refreshSite } from "@bloom/next-app/site-refresh";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { VerifyState } from "@/app/actions/auth";
import { clearPending, isExpired, parseSignInEmail, readPending, writePending } from "@/lib/pending-login";
import { endSession, requireUser } from "@/lib/session";
import { services } from "@/services";

// Account page: sends a code to the new email. Nothing changes until that
// code is confirmed on /account/verify.
//test this feature
export async function requestChangeCode(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const raw = text(form, "identifier");
  const parsed = parseSignInEmail(raw, "Enter your new email address.");
  if ("error" in parsed) return { errors: { identifier: parsed.error }, values: { identifier: raw } };
  const { to } = parsed;
  if (user.email === to.value)
    return { errors: { identifier: "That is already on your account." }, values: { identifier: raw } };

  const result = await services.auth.requestCode(to);
  if (!result.ok) {
    const pending = await readPending();
    if (pending?.to.value !== to.value || pending.intent !== "change") {
      return { message: "Please wait a few seconds before asking for another code.", values: { identifier: raw } };
    }
  } else {
    await writePending({ to, intent: "change", sentAt: Date.now(), attempts: 0 });
  }
  redirect("/account/verify");
}

export async function verifyChangeCode(_prev: VerifyState, form: FormData): Promise<VerifyState> {
  const user = await requireUser();
  const pending = await readPending();
  if (!pending || pending.intent !== "change") redirect("/account");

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

  const result = await services.auth.changeIdentifier(user.id, pending.to, code);
  if (!result.ok) {
    if (result.reason === "taken") return { error: "taken", sentAt: pending.sentAt };
    const next = { ...pending, attempts: pending.attempts + 1 };
    await writePending(next);
    return { error: isExpired(next) ? "expired" : "wrong", sentAt: pending.sentAt };
  }
  await clearPending();
  revalidatePath("/", "layout");
  redirect("/account?changed=email");
}

export async function cancelChange() {
  await clearPending();
  redirect("/account");
}

// "Delete my account": deactivates it (core deactivateAccount). Nothing is
// deleted; the profile and listings leave Bloom and the email is freed.
export async function deleteAccount(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const reason = oneOf(SELF_DELETE_REASONS, text(form, "reason"));
  const comment = text(form, "comment");
  const errors: Record<string, string> = {};
  if (!reason) errors.reason = "Choose a reason.";
  if (comment.length > DELETION_REASON_MAX) errors.comment = `Keep it under ${DELETION_REASON_MAX} characters.`;
  if (text(form, "confirm") !== "yes") errors.confirm = "Tick the box to confirm you want to delete your account.";
  if (!reason || Object.keys(errors).length) return { errors, values: formValues(form) };

  await deactivateAccount(
    services,
    { userId: user.id, providerId: user.providerId },
    { reason: selfDeletionReason(reason, comment), riskStatus: "CLEAR", by: "self" },
  );
  if (user.providerId) refreshSite();
  await endSession();
  await clearPending();
  redirect("/account-deleted");
}
