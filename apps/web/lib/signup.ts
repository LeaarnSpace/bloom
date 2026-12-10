import { normalizeEmail, type SignupList } from "@bloom/core";
import { getActiveDesign } from "@bloom/designs/server";
import { services } from "@/services";

/**
 * Adds a form's email to a sign-up list (the main site's and What's on's lists
 * share one table). False when the email isn't valid. Signing up again looks
 * the same as signing up, and so does a bot: the hidden "website" field is
 * empty for people, and a filled one is quietly dropped.
 */
export async function signUp(form: FormData, list: SignupList): Promise<boolean> {
  const email = normalizeEmail(String(form.get("email") ?? ""));
  if (!email) return false;
  if (!form.get("website")) {
    const { id } = await getActiveDesign();
    await services.waitlist.add({ email, list, designId: id, createdAt: new Date().toISOString() });
  }
  return true;
}
