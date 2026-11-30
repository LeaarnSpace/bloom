"use server";

import {
  BUSINESS_TYPES,
  QUALIFICATION_LIMIT,
  isCategory,
  parseIdentifier,
  type Provider,
  type ProviderInput,
  type Qualification,
  type StoredFile,
  syncProviderPictures,
} from "@bloom/core";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import { EMAIL, file, normaliseUrl, text, valuesOf, type FormState } from "@/lib/forms";
import { parseArea } from "@/lib/options";
import { requireProvider, requireUser } from "@/lib/session";
import { removeUploads, storeUpload } from "@/lib/uploads";
import { services } from "@/services";

const PROVIDER_TIME_ZONE = "Africa/Lagos";

function phoneOrError(raw: string): { value?: string; error?: string } {
  if (!raw) return {};
  const id = parseIdentifier(raw);
  return id?.kind === "phone"
    ? { value: id.value }
    : { error: "Enter a Nigerian mobile number, for example 0801 234 5678." };
}

// Step 2 (439:9173) and its editing variant (1209:2).
export async function saveProfileDetails(edit: boolean, _prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const existing = user.providerId ? await services.providers.getById(user.providerId) : null;
  const intent = text(form, "intent");
  // "Save and finish later" keeps whatever is valid; the rest is checked on continue.
  const strict = intent !== "later";
  const errors: Record<string, string> = {};

  const name = text(form, "name");
  if (!name) errors.name = "Enter the name parents will see.";
  else if (name.length > 80) errors.name = "Keep the name under 80 characters.";

  const category = text(form, "category");
  if (category && !isCategory(category)) errors.category = "Choose a category from the list.";
  else if (!category && strict) errors.category = "Choose the category that fits best.";

  const description = text(form, "description");
  if (!description && strict) errors.description = "Tell parents a little about what you offer.";
  else if (description.length > 600) errors.description = "Keep this under 600 characters.";

  const phone = phoneOrError(text(form, "phone"));
  if (phone.error) errors.phone = phone.error;

  const whatsappMode = text(form, "whatsappMode");
  const whatsapp = whatsappMode === "other" ? phoneOrError(text(form, "whatsapp")) : {};
  if (whatsapp.error) errors.whatsapp = whatsapp.error;
  else if (whatsappMode === "other" && !whatsapp.value && strict) errors.whatsapp = "Enter your WhatsApp number.";

  const publicEmail = text(form, "publicEmail").toLowerCase();
  if (publicEmail && !EMAIL.test(publicEmail)) errors.publicEmail = "Enter a valid email address.";
  if (strict && !phone.value && !publicEmail && !phone.error && !errors.publicEmail) {
    errors.phone = "Give a phone number or email parents can reach.";
  }

  const websiteRaw = text(form, "website");
  const website = websiteRaw ? normaliseUrl(websiteRaw) : null;
  if (websiteRaw && !website) errors.website = "Enter a web address, for example bluewaveswim.ng.";

  const areaRaw = text(form, "area");
  const place = areaRaw ? parseArea(areaRaw) : null;
  if (areaRaw && !place) errors.area = "Choose an area from the list.";
  else if (!place && strict) errors.area = "Choose the area you work in.";

  if (Object.keys(errors).length) return { errors, values: valuesOf(form), message: "Check the highlighted fields." };

  const changes: Partial<ProviderInput> = {
    name,
    description,
    category: category || undefined,
    phone: phone.value,
    whatsapp: whatsapp.value,
    publicEmail: publicEmail || undefined,
    website: website ?? undefined,
    area: place?.area,
    city: place?.city ?? existing?.city ?? "Lagos",
  };

  if (existing) {
    await services.providers.update(existing.id, changes);
  } else {
    const created = await services.providers.create({
      ...changes,
      name,
      description,
      city: changes.city!,
      timeZone: PROVIDER_TIME_ZONE,
    });
    await services.auth.linkProvider(user.id, created.id);
  }
  revalidatePath("/", "layout");

  if (edit) redirect("/profile/preview");
  redirect(intent === "later" ? "/dashboard" : "/profile/credentials");
}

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
  const { provider } = await requireProvider();
  const intent = text(form, "intent");
  const errors: Record<string, string> = {};
  const discarded: StoredFile[] = [];

  const yearsRaw = text(form, "yearsExperience");
  const years = yearsRaw === "" ? undefined : Number(yearsRaw);
  if (years !== undefined && (!Number.isInteger(years) || years < 0 || years > 60))
    errors.yearsExperience = "Choose from the list.";

  const experienceSummary = text(form, "experienceSummary");
  if (experienceSummary.length > 600) errors.experienceSummary = "Keep this under 600 characters.";

  // Qualifications: replace, remove, add.
  let qualifications: Qualification[] = [...(provider.qualifications ?? [])];
  for (const q of qualifications) {
    const upload = file(form, `replace:${q.id}`);
    if (!upload) continue;
    const stored = await storeUpload(upload, "document");
    if (!stored.ok) errors[`qual:${q.id}`] = stored.error;
    else {
      discarded.push(q.file);
      qualifications = qualifications.map((x) => (x.id === q.id ? { ...x, file: stored.file } : x));
    }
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

  let logo = provider.logo;
  const logoUpload = file(form, "logo");
  if (logoUpload) {
    const stored = await storeUpload(logoUpload, "logo");
    if (!stored.ok) errors.logo = stored.error;
    else {
      if (logo) discarded.push(logo);
      logo = stored.file;
    }
  }

  const registrationNumber = text(form, "cacNumber").toUpperCase();
  const businessType = text(form, "businessType");
  if (businessType && !BUSINESS_TYPES.includes(businessType)) errors.businessType = "Choose from the list.";
  if (registrationNumber && !/^(RC|BN|IT)?\s?\d{4,8}$/.test(registrationNumber)) {
    errors.cacNumber = "Enter the number on your certificate, for example RC 1234567.";
  }
  let certificate = provider.cac?.certificate;
  const certUpload = file(form, "cacCertificate");
  if (certUpload) {
    const stored = await storeUpload(certUpload, "document");
    if (!stored.ok) errors.cacCertificate = stored.error;
    else {
      if (certificate) discarded.push(certificate);
      certificate = stored.file;
    }
  }
  if (intent === "remove-cac-cert" && certificate) {
    discarded.push(certificate);
    certificate = undefined;
  }

  let safetyPolicy = provider.safetyPolicy;
  const policyUpload = file(form, "safetyPolicy");
  if (policyUpload) {
    const stored = await storeUpload(policyUpload, "document");
    if (!stored.ok) errors.safetyPolicy = stored.error;
    else {
      if (safetyPolicy) discarded.push(safetyPolicy);
      safetyPolicy = stored.file;
    }
  }
  if (intent === "remove-safety" && safetyPolicy) {
    discarded.push(safetyPolicy);
    safetyPolicy = undefined;
  }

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
    yearsExperience: errors.yearsExperience ? provider.yearsExperience : years,
    experienceSummary: experienceSummary || undefined,
    qualifications,
    logo,
    cac: errors.cacNumber || errors.businessType ? provider.cac : cac,
    safetyPolicy,
  });
  await Promise.all([removeUploads(discarded), updated && syncProviderPictures(services, updated)]);
  revalidatePath("/", "layout");

  if (Object.keys(errors).length)
    return { errors, values: valuesOf(form), message: finishing ? "Check the highlighted fields." : undefined };

  if (finishing) {
    // Only a change to the CAC details needs a new check ("nothing else is reset").
    if (cac && (!provider.verificationSubmittedAt || cacChanged(provider.cac, cac))) {
      const pending = await services.providers.submitForVerification(provider.id);
      if (pending) await syncProviderPictures(services, pending);
    }
    revalidatePath("/", "layout");
    redirect("/profile/preview");
  }
  if (intent === "back") redirect(edit ? "/profile/preview" : "/profile/details");
  return { savedAt: Date.now() };
}

// Step 4 (439:9345) → 439:9444.
export async function publishProfile() {
  const { provider } = await requireProvider();
  await services.providers.publish(provider.id);
  revalidatePath("/", "layout");
  redirect("/profile/live");
}
