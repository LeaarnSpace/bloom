"use server";

import { revalidatePath } from "next/cache";
import { normalizeEmail, type SignupList } from "@bloom/core";
import { getActiveDesign, saveDesignChoice } from "@bloom/designs/server";
import { services as siteServices } from "@/services";

// The design toggle. The cookie is shared with the main site.
export async function setDesign(formData: FormData) {
  await saveDesignChoice(formData);
  revalidatePath("/", "layout");
}

export interface FormState {
  error?: string;
  /** Signed up: the form shows a thank-you in its place. */
  done?: boolean;
}

// The weekly round-up and "Stay in the loop": an email on the shared sign-up
// list (the same table as the main site's), marked with which list it's for.
// Signing up again looks the same as signing up. WhatsApp isn't collected
// here: people join the channel themselves.
export async function joinList(list: SignupList, _prev: FormState, form: FormData): Promise<FormState> {
  const email = normalizeEmail(String(form.get("email") ?? ""));
  if (!email) return { error: "Enter a valid email address." };
  // A field people can't see; bots fill it in. Looks like success to them.
  if (!form.get("website")) {
    const { id } = await getActiveDesign();
    await siteServices.waitlist.add({ email, list, designId: id, createdAt: new Date().toISOString() });
  }
  return { done: true };
}
