"use server";

import { listingUploads, parseIdentifier, providerUploads } from "@bloom/core";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { VerifyState } from "@/app/actions/auth";
import { text, type FormState } from "@/lib/forms";
import { clearPending, isExpired, readPending, writePending } from "@/lib/pending-login";
import { endSession, requireUser } from "@/lib/session";
import { removeUploads } from "@/lib/uploads";
import { services } from "@/services";

// Account page: sends a code to the new email or phone. Nothing changes
// until that code is confirmed on /account/verify.
export async function requestChangeCode(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const raw = text(form, "identifier");
  const to = parseIdentifier(raw);
  if (!to)
    return {
      errors: {
        identifier: raw
          ? "Enter a valid email address or Nigerian mobile number."
          : "Enter your new email address or phone number.",
      },
      values: { identifier: raw },
    };
  if (user[to.kind] === to.value)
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
  redirect(`/account?changed=${pending.to.kind}`);
}

export async function cancelChange() {
  await clearPending();
  redirect("/account");
}

// Deletes the account and everything it owns: listings, enquiries, leads,
// uploaded files, the provider profile, then the user and their sessions.
export async function deleteAccount(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  if (text(form, "confirm") !== "yes")
    return { errors: { confirm: "Tick the box to confirm you want to delete your account." } };

  const provider = user.providerId ? await services.providers.getById(user.providerId) : null;
  if (provider) {
    const listings = await services.listings.listByProvider(provider.id);
    const files = [...providerUploads(provider), ...listings.flatMap(listingUploads)];
    await Promise.all(listings.map((l) => services.listings.remove(l.id)));
    await services.enquiries.removeByProvider(provider.id);
    await removeUploads(files);
    await services.providers.remove(provider.id);
  }
  await endSession();
  await services.auth.deleteUser(user.id);
  await clearPending();
  redirect("/account-deleted");
}
