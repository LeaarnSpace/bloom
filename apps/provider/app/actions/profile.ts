"use server";

import {
  BUSINESS_TYPES,
  canPublish,
  QUALIFICATION_LIMIT,
  formFile as file,
  formText as text,
  formValues,
  parseProviderProfile,
  type FormState,
  type Provider,
  type ProviderInput,
  type Qualification,
  type StoredFile,
  type User,
  PLATFORM_TIME_ZONE,
  restrictedAccountMessage,
  syncProviderPictures,
} from "@bloom/core";
import { refreshSite } from "@bloom/next-app/site-refresh";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import { parseArea } from "@/lib/areas";
import { DEFAULT_STATE } from "@/lib/options";
import { getCurrentProvider, requireProvider, requireUser } from "@/lib/session";
import { CONTACT_EMAIL } from "@/lib/site";
import { removeUploads, replaceUpload, storeUpload } from "@/lib/uploads";
import { services } from "@/services";

// Until they publish it, parents can't see a profile.
function refreshIfPublic(provider: Provider) {
  if (provider.publishedAt) refreshSite("activities");
}

// A published profile's edits go straight to parents, which restricted accounts can't do.
const canEditLive = (user: User, provider: Provider) => !provider.publishedAt || canPublish(user);

const restricted = (form: FormData): FormState => ({
  message: restrictedAccountMessage(CONTACT_EMAIL),
  values: formValues(form),
});

// Step 2 (439:9173) and its editing variant (1209:2). The field rules are
// core's, shared with the back office.
export async function saveProfileDetails(edit: boolean, _prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const existing = await getCurrentProvider();
  if (existing && !canEditLive(user, existing)) return restricted(form);
  const intent = text(form, "intent");
  // "Save and finish later" keeps whatever is valid; the rest is checked on continue.
  const strict = intent !== "later";

  const whatsappMode = text(form, "whatsappMode");
  const raw = {
    name: text(form, "name"),
    category: text(form, "category"),
    description: text(form, "description"),
    phone: text(form, "phone"),
    whatsapp: whatsappMode === "other" ? text(form, "whatsapp") : "",
    publicEmail: text(form, "publicEmail"),
    website: text(form, "website"),
  };
  const parsed = parseProviderProfile(raw);
  const values = parsed.values;
  const errors: Record<string, string> = { ...parsed.errors };

  // Missing answers; name is always needed, the rest only to continue.
  if (!raw.name) errors.name = "Enter the name parents will see.";
  if (strict) {
    if (!raw.category) errors.category = "Choose the category that fits best.";
    if (!raw.description) errors.description = "Tell parents a little about what you offer.";
    if (whatsappMode === "other" && !raw.whatsapp) errors.whatsapp = "Enter your WhatsApp number.";
    if (!raw.phone && !raw.publicEmail) errors.phone = "Give a phone number or email parents can reach.";
  } else if (!raw.description) delete errors.description;

  const areaRaw = text(form, "area");
  const place = areaRaw ? await parseArea(areaRaw) : null;
  if (areaRaw && !place) errors.area = "Choose an area from the list.";
  else if (!place && strict) errors.area = "Choose the area you work in.";

  if (Object.keys(errors).length) return { errors, values: formValues(form), message: "Check the highlighted fields." };

  const changes: Partial<ProviderInput> = {
    ...values,
    area: place?.area,
    city: place?.city ?? existing?.city ?? DEFAULT_STATE,
  };

  if (existing) {
    await services.providers.update(existing.id, changes);
    refreshIfPublic(existing);
  } else {
    const created = await services.providers.create({
      ...changes,
      name: raw.name,
      description: raw.description,
      city: changes.city!,
      timeZone: PLATFORM_TIME_ZONE,
    });
    await services.auth.linkProvider(user.id, created.id);
  }
  revalidatePath("/", "layout");

  if (edit) redirect("/profile/preview");
  redirect(intent === "later" ? "/dashboard" : "/profile/credentials");
}

// What the public site shows from the credentials step (apps/web provider
// pages): the logo, years of experience, the "Bloom Verified" state and which
// checks are on file. Anything else here (documents, the experience summary,
// CAC numbers) stays private, so saving it doesn't need the site refreshed.
const publicCredentials = (p: Provider) =>
  JSON.stringify([
    p.status,
    p.logo?.key,
    p.yearsExperience,
    !!p.cac,
    !!p.safetyPolicy,
    (p.qualifications ?? []).map((q) => q.title),
  ]);

function cacChanged(before: Provider["cac"], after: Provider["cac"]): boolean {
  return (
    before?.registrationNumber !== after?.registrationNumber ||
    before?.businessType !== after?.businessType ||
    before?.certificate?.key !== after?.certificate?.key
  );
}

// Step 3 (439:9244) and its editing variant (1209:181). Every submit saves the
// whole form; `intent` says what else to do. File inputs submit on change, so
// uploads save straight away ("All changes saved").
export async function saveCredentials(edit: boolean, _prev: FormState, form: FormData): Promise<FormState> {
  const { user, provider } = await requireProvider();
  if (!canEditLive(user, provider)) return restricted(form);
  const intent = text(form, "intent");
  const discarded: StoredFile[] = [];

  const experience = parseProviderProfile({
    yearsExperience: text(form, "yearsExperience"),
    experienceSummary: text(form, "experienceSummary"),
  });
  const errors: Record<string, string> = { ...experience.errors };

  // Qualifications: replace, remove, add.
  let qualifications: Qualification[] = [];
  for (const q of provider.qualifications ?? []) {
    const replaced = await replaceUpload(q.file, file(form, `replace:${q.id}`), "document", {
      errors,
      errorKey: `qual:${q.id}`,
      discard: discarded,
    });
    qualifications.push({ ...q, file: replaced ?? q.file });
  }
  if (intent.startsWith("remove-qual:")) {
    const id = intent.slice("remove-qual:".length);
    const gone = qualifications.find((q) => q.id === id);
    if (gone) discarded.push(gone.file);
    qualifications = qualifications.filter((q) => q.id !== id);
  }
  const newTitle = text(form, "newQualTitle");
  const newFile = file(form, "newQualFile");
  if (intent === "add-qualification" || newTitle || newFile) {
    if (qualifications.length >= QUALIFICATION_LIMIT)
      errors.newQual = `You can add up to ${QUALIFICATION_LIMIT} qualifications.`;
    else if (!newTitle) errors.newQual = "Name the qualification, for example “Lifeguard certification”.";
    else if (!newFile) errors.newQual = "Choose the certificate to upload.";
    else {
      const stored = await storeUpload(newFile, "document");
      if (!stored.ok) errors.newQual = stored.error;
      else qualifications.push({ id: randomUUID().slice(0, 8), title: newTitle.slice(0, 80), file: stored.file });
    }
  }

  const logo = await replaceUpload(provider.logo, file(form, "logo"), "logo", {
    errors,
    errorKey: "logo",
    discard: discarded,
  });

  const registrationNumber = text(form, "cacNumber").toUpperCase();
  const businessType = text(form, "businessType");
  if (businessType && !BUSINESS_TYPES.includes(businessType)) errors.businessType = "Choose from the list.";
  if (registrationNumber && !/^(RC|BN|IT)?\s?\d{4,8}$/.test(registrationNumber)) {
    errors.cacNumber = "Enter the number on your certificate, for example RC 1234567.";
  }
  // A new file wins over "Remove" in the same submit.
  const cacUpload = file(form, "cacCertificate");
  const certificate = await replaceUpload(provider.cac?.certificate, cacUpload, "document", {
    errors,
    errorKey: "cacCertificate",
    discard: discarded,
    remove: intent === "remove-cac-cert" && !cacUpload,
  });

  const safetyUpload = file(form, "safetyPolicy");
  const safetyPolicy = await replaceUpload(provider.safetyPolicy, safetyUpload, "document", {
    errors,
    errorKey: "safetyPolicy",
    discard: discarded,
    remove: intent === "remove-safety" && !safetyUpload,
  });

  // Verification is optional, but half-filled CAC details are a mistake.
  const finishing = intent === "submit" || intent === "save";
  if (finishing && (registrationNumber || businessType || certificate) && !(registrationNumber && businessType)) {
    if (!registrationNumber) errors.cacNumber = "Enter your CAC registration number, or clear the CAC details.";
    if (!businessType) errors.businessType = "Choose your business type.";
  }

  const cac =
    registrationNumber || businessType || certificate ? { registrationNumber, businessType, certificate } : undefined;
  // Save everything valid even when something else failed, so nothing typed or
  // uploaded is lost.
  const updated = await services.providers.update(provider.id, {
    yearsExperience: errors.yearsExperience ? provider.yearsExperience : experience.values.yearsExperience,
    experienceSummary: errors.experienceSummary ? provider.experienceSummary : experience.values.experienceSummary,
    qualifications,
    logo,
    cac: errors.cacNumber || errors.businessType ? provider.cac : cac,
    safetyPolicy,
  });
  // The logo only needs (un)publishing when it changed; a replaced one is taken down by removeUploads.
  const logoChanged = updated?.logo?.key !== provider.logo?.key;
  await Promise.all([removeUploads(discarded), updated && logoChanged && syncProviderPictures(services, updated)]);
  // Auto-save runs on every change, so the site is only told when parents would see a difference.
  const refreshed = !!updated && publicCredentials(updated) !== publicCredentials(provider);
  if (refreshed) refreshIfPublic(provider);
  revalidatePath("/", "layout");

  if (Object.keys(errors).length)
    return { errors, values: formValues(form), message: finishing ? "Check the highlighted fields." : undefined };

  if (finishing) {
    // Only a change to the CAC details needs a new check ("nothing else is reset").
    if (cac && (!provider.verificationSubmittedAt || cacChanged(provider.cac, cac))) {
      const pending = await services.providers.submitForVerification(provider.id);
      if (pending) await syncProviderPictures(services, pending);
      // Back to "pending": the Verified badge and logo come off the public profile.
      if (!refreshed) refreshIfPublic(provider);
    }
    redirect("/profile/preview");
  }
  if (intent === "back") redirect(edit ? "/profile/preview" : "/profile/details");
  return { savedAt: Date.now() };
}

// Step 4 (439:9345) → 439:9444.
export async function publishProfile() {
  const { user, provider } = await requireProvider();
  // Restricted accounts can't publish (the layout says why).
  if (!canPublish(user)) redirect("/profile/preview");
  await services.providers.publish(provider.id);
  refreshSite("activities");
  revalidatePath("/", "layout");
  redirect("/profile/live");
}
