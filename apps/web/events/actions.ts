"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AGE_BANDS, parseIdentifier, ROUNDUP_CHANNELS, type AgeBand, type RoundupChannel } from "@bloom/core";
import { saveDesignChoice } from "@bloom/designs/server";
import { services } from "@/events/services";
import { withBase } from "@/events/lib/paths";

// The design toggle. The cookie is shared with the main site.
export async function setDesign(formData: FormData) {
  await saveDesignChoice(formData);
  revalidatePath("/", "layout");
}

export interface FormState {
  error?: string;
}

const CONTACT_ERRORS: Record<RoundupChannel, string> = {
  email: "Enter a valid email address.",
  whatsapp: "Enter a Nigerian mobile number, like 0803 123 4567.",
};

// The weekly round-up (email or WhatsApp). Signing up again is not an error.
export async function subscribeToRoundup(_prev: FormState, form: FormData): Promise<FormState> {
  const channel = (ROUNDUP_CHANNELS as readonly string[]).includes(String(form.get("channel")))
    ? (form.get("channel") as RoundupChannel)
    : "email";
  const contact = parseIdentifier(String(form.get("contact") ?? ""));
  if (!contact || contact.kind !== (channel === "email" ? "email" : "phone")) return { error: CONTACT_ERRORS[channel] };

  const band = String(form.get("ageBand") ?? "");
  const ageBand = AGE_BANDS.some((b) => b.id === band) ? (band as AgeBand) : undefined;
  const state = String(form.get("state") ?? "").trim() || undefined;

  await services().roundup.add({ channel, contact: contact.value, ageBand, state });
  redirect(withBase(`/round-up?channel=${channel}`));
}
