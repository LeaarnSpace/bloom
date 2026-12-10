"use server";

import type { SignupList } from "@bloom/core";
import { signUp } from "@/lib/signup";

export interface FormState {
  error?: string;
  /** Signed up: the form shows a thank-you in its place. */
  done?: boolean;
}

// The weekly round-up and "Stay in the loop": an email on the shared sign-up
// list, marked with which list it's for. WhatsApp isn't collected here:
// people join the channel themselves.
export async function joinList(list: SignupList, _prev: FormState, form: FormData): Promise<FormState> {
  return (await signUp(form, list)) ? { done: true } : { error: "Enter a valid email address." };
}
