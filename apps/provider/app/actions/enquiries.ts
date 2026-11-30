"use server";

import type { Enquiry, Provider } from "@bloom/core";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { trialMessage } from "@/lib/enquiry-view";
import { text, valuesOf, type FormState } from "@/lib/forms";
import { DURATIONS } from "@/lib/options";
import { requireProvider } from "@/lib/session";
import { services } from "@/services";

const MAX_MESSAGE = 1000;

// Every action re-checks that the enquiry belongs to the signed-in provider.
async function ownEnquiry(id: string): Promise<{ provider: Provider; enquiry: Enquiry }> {
  const { provider } = await requireProvider();
  const enquiry = await services.enquiries.getById(id);
  if (!enquiry || enquiry.providerId !== provider.id) redirect("/enquiries");
  return { provider, enquiry };
}

function done(id: string) {
  revalidatePath("/enquiries", "layout");
  revalidatePath(`/enquiries/${id}`);
}

// Reply box and quick actions on "Review and respond" (439:9586).
export async function sendReply(id: string, _prev: FormState, form: FormData): Promise<FormState> {
  const { provider, enquiry } = await ownEnquiry(id);
  const intent = text(form, "intent") || "send";
  const body = text(form, "body");

  if (intent === "send-safety" || intent === "send-price") {
    const listing = await services.listings.getById(enquiry.listingId);
    const attachment =
      intent === "send-safety"
        ? provider.safetyPolicy
        : listing?.providerId === provider.id
          ? listing.priceList
          : undefined;
    if (!attachment) return { message: "That file is no longer available.", values: { body } };
    await services.enquiries.reply(id, {
      body: body || (intent === "send-safety" ? "Our safety policy is attached." : "Our price list is attached."),
      attachment,
    });
  } else {
    if (!body) return { errors: { body: "Write a reply first." } };
    if (body.length > MAX_MESSAGE)
      return {
        errors: { body: `Keep replies under ${MAX_MESSAGE.toLocaleString("en-NG")} characters.` },
        values: { body },
      };
    await services.enquiries.reply(id, { body });
  }
  done(id);
  return { savedAt: Date.now() };
}

// "Agree trial details" (439:9653): posts the details into the chat.
export async function agreeTrial(id: string, _prev: FormState, form: FormData): Promise<FormState> {
  await ownEnquiry(id);
  const errors: Record<string, string> = {};
  const date = text(form, "date");
  const startTime = text(form, "startTime");
  const durationMinutes = Number(text(form, "durationMinutes"));
  const venue = text(form, "venue");
  const whatToBring = text(form, "whatToBring");

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T12:00:00Z`)))
    errors.date = "Choose the trial date.";
  if (!/^([01]\d|2[0-3]):[03]0$/.test(startTime)) errors.startTime = "Choose a start time.";
  if (!DURATIONS.includes(durationMinutes)) errors.durationMinutes = "Choose how long the trial lasts.";
  if (!venue) errors.venue = "Say where the trial takes place.";
  else if (venue.length > 160) errors.venue = "Keep the venue under 160 characters.";
  if (whatToBring.length > 300) errors.whatToBring = "Keep this under 300 characters.";
  if (Object.keys(errors).length) return { errors, message: "Check the highlighted fields.", values: valuesOf(form) };

  const trial = { date, startTime, durationMinutes, venue, whatToBring };
  await services.enquiries.agreeTrial(id, trial, trialMessage(trial));
  done(id);
  redirect(`/enquiries/${id}`);
}

// "Follow up or close" (439:9698). One follow-up per enquiry.
export async function sendFollowUp(id: string, _prev: FormState, form: FormData): Promise<FormState> {
  await ownEnquiry(id);
  const body = text(form, "body");
  if (!body) return { errors: { body: "Write a short message first." } };
  if (body.length > MAX_MESSAGE) return { errors: { body: "Keep the message shorter." }, values: { body } };
  const result = await services.enquiries.followUp(id, body);
  if (!result.ok) return { message: "You have already sent a follow-up for this enquiry.", values: { body } };
  done(id);
  redirect(`/enquiries/${id}`);
}

export async function setEnquiryStatus(id: string, status: "closed" | "inactive"): Promise<void> {
  await ownEnquiry(id);
  await services.enquiries.setStatus(id, status);
  done(id);
  redirect("/enquiries");
}
