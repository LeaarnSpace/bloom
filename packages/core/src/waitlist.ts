import { isEmail } from "./auth";
// Email sign-ups, on one list per purpose. Emails are personal data (NDPA
// 2023): collect only what is needed, and only after the visitor has seen the
// privacy notice.

// "loop": "Stay in the loop" (news about Bloom). "roundup": the weekly What's
// on round-up, sent on Fridays. The same email can be on both.
export const SIGNUP_LISTS = ["loop", "roundup"] as const;
export type SignupList = (typeof SIGNUP_LISTS)[number];

export interface WaitlistSignup {
  // Lower-cased, trimmed.
  email: string;
  list: SignupList;
  // Which design the visitor saw when they signed up, to compare designs.
  designId: string;
  // UTC instant (ISO 8601 with "Z").
  createdAt: string;
}

// Loose on purpose (core isEmail): the browser's type="email" check does the strict part.
export function normalizeEmail(raw: string): string | null {
  const email = raw.trim().toLowerCase();
  return email.length <= 254 && isEmail(email) ? email : null;
}
