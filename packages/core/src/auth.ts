import type { RiskStatus } from "./account-rules";

export type IdentifierKind = "email" | "phone";

export interface Identifier {
  kind: IdentifierKind;
  value: string;
}

export type Role = "provider" | "admin";

export interface User {
  id: string;
  email?: string;
  phone?: string;
  role: Role;
  providerId?: string;
  // Only accounts that can sign in are ever returned (account-rules canSignIn).
  riskStatus: RiskStatus;
}

export interface Session {
  token: string;
  userId: string;
  expiresAt: string;
}

// No "#" after the @: freed emails ("a@b.com#deleted-…") are never addresses.
const EMAIL = /^[^\s@]+@[^\s@#]+\.[^\s@#]+$/;

/** Looks like an email address (something@something.tld, no spaces). The one check every app uses. */
export const isEmail = (value: string): boolean => EMAIL.test(value);

/** A valid email address, lowercased, or null. */
export function parseEmail(raw: string): string | null {
  const email = raw.trim().toLowerCase();
  return EMAIL.test(email) ? email : null;
}

// E.164: "+", a country code that doesn't start with 0, then the number; 8 to
// 15 digits in all.
const E164 = /^\+[1-9]\d{7,14}$/;
// Nigerian numbers have 7 to 10 digits after +234 (mobiles 10, landlines fewer).
const NIGERIA = /^\+234\d{7,10}$/;

/**
 * Any phone number, as E.164 (+2348031234567, +447911123456), or null.
 *
 * - With a country code: "+44 7911 123456" or "0044 7911 123456".
 * - Without one, it's taken as Nigerian: "0803 123 4567" or "234 803 123 4567".
 *
 * Spaces, dashes, dots and brackets are ignored. Only the shape is checked
 * (how many digits for the country isn't, except for Nigeria): a full check
 * per country needs a numbering-plan library, which isn't worth its size here.
 */
export function parsePhone(raw: string): string | null {
  const compact = raw.trim().replace(/[\s().-]/g, "");
  const phone = compact.startsWith("+")
    ? compact
    : compact.startsWith("00")
      ? `+${compact.slice(2)}`
      : compact.startsWith("234")
        ? `+${compact}`
        : compact.startsWith("0")
          ? `+234${compact.slice(1)}`
          : null; // digits with no country code and no leading 0: can't tell where from
  if (!phone || !E164.test(phone)) return null;
  return phone.startsWith("+234") && !NIGERIA.test(phone) ? null : phone;
}

/** An email or a phone number, saying which (for accounts that may have either). */
export function parseIdentifier(raw: string): Identifier | null {
  const email = parseEmail(raw);
  if (email) return { kind: "email", value: email };
  const phone = parsePhone(raw);
  return phone ? { kind: "phone", value: phone } : null;
}

/** How long a sign-in code works. The code email says so. */
export const SIGN_IN_CODE_MINUTES = 10;
export const SIGN_IN_CODE_TTL_MS = SIGN_IN_CODE_MINUTES * 60 * 1000;
/** How soon another code can be sent to the same address. */
export const RESEND_COOLDOWN_MS = 30 * 1000;
/**
 * Wrong guesses before a code stops working. Also counted per address across
 * new codes: this many within SIGN_IN_FAILURE_WINDOW_MS locks the address.
 */
export const MAX_ATTEMPTS = 5;
/** How long wrong guesses count towards a lock. */
export const SIGN_IN_FAILURE_WINDOW_MS = 15 * 60 * 1000;
/** How long a locked address can't get or use a code (requestCode says "rate_limited"). */
export const SIGN_IN_LOCKOUT_MS = 15 * 60 * 1000;
/** Codes sent to one address in 24 hours, at most. */
export const MAX_CODES_PER_DAY = 10;
export const CODE_DAY_MS = 24 * 60 * 60 * 1000;
/** How long a signed-in session lasts (30 days). */
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
