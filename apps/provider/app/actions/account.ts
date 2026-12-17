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
import {
  clearPending,
  parseSignInEmail,
  readPending,
  readVerifyForm,
  SEND_CODE_MESSAGES,
  sendPendingCode,
  wrongCode,
  type VerifyState,
} from "@/lib/pending-login";
import { endSession, requireUser } from "@/lib/session";
import { services } from "@/services";

// Account page: sends a code to the new email. Nothing changes until that
// code is confirmed on /account/verify.
export async function requestChangeCode(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const raw = text(form, "identifier");
  const parsed = parseSignInEmail(raw, "Enter your new email address.");
  if ("error" in parsed) return { errors: { identifier: parsed.error }, values: { identifier: raw } };
  const { to } = parsed;
  if (user.email === to.value)
    return { errors: { identifier: "That is already on your account." }, values: { identifier: raw } };

  const sent = await sendPendingCode(to, "change", { sameIntent: true });
  if (sent !== "sent") return { message: SEND_CODE_MESSAGES[sent], values: { identifier: raw } };
  redirect("/account/verify");
}

export async function verifyChangeCode(_prev: VerifyState, form: FormData): Promise<VerifyState> {
  const user = await requireUser();
  const pending = await readPending();
  if (!pending || pending.intent !== "change") redirect("/account");

  const read = await readVerifyForm(pending, form);
  if ("state" in read) return read.state;

  const result = await services.auth.changeIdentifier(user.id, pending.to, read.code);
  if (!result.ok) return result.reason === "taken" ? { error: "taken", sentAt: pending.sentAt } : wrongCode(pending);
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
  if (user.providerId) refreshSite("activities");
  await endSession();
  await clearPending();
  redirect("/account-deleted");
}
