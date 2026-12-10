"use server";

import { redirect } from "next/navigation";
import { signUp } from "@/lib/signup";

// Works without JavaScript: a plain form post, then a redirect back to the page.
// The response never says whether the email was already on the list.
export async function joinWaitlist(formData: FormData) {
  // The browser's type="email" check normally stops bad input before it gets here.
  if (!(await signUp(formData, "loop"))) redirect("/#signup");
  redirect("/?joined=1#signup");
}
