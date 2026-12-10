import type { Provider, ProviderInput } from "./domain";

// Provider accounts: deactivation and risk status. Every app checks an account
// with these rules; adapters store the fields and apply them in their queries.
//
// Deleting an account never deletes data: it is deactivated (deleted_at) and
// stays on record. Each account also has a risk status, which applies whether
// it is active or deactivated.

export const RISK_STATUSES = ["CLEAR", "UNDER_REVIEW", "RESTRICTED", "SUSPECTED_FRAUD", "CONFIRMED_FRAUD"] as const;
export type RiskStatus = (typeof RISK_STATUSES)[number];
export const isRiskStatus = (value: unknown): value is RiskStatus => RISK_STATUSES.includes(value as RiskStatus);

export const RISK_LABELS: Record<RiskStatus, string> = {
  CLEAR: "Clear",
  UNDER_REVIEW: "Under review",
  RESTRICTED: "Restricted",
  SUSPECTED_FRAUD: "Suspected fraud",
  CONFIRMED_FRAUD: "Confirmed fraud",
};

/** What each status does, for staff choosing one. */
export const RISK_EFFECTS: Record<RiskStatus, string> = {
  CLEAR: "Normal.",
  UNDER_REVIEW: "Can sign in and stays on the site. Flagged for staff.",
  RESTRICTED: "Can sign in, but can’t submit listings for review or publish.",
  SUSPECTED_FRAUD: "Can’t sign in. Profile and listings hidden from the site.",
  CONFIRMED_FRAUD: "Can’t sign in. Profile and listings hidden from the site.",
};

/** The fields every rule here reads. */
export interface AccountState {
  riskStatus: RiskStatus;
  /** UTC instant; set while the account is deactivated. */
  deletedAt?: string;
}

/** Statuses that close sign-in and hide the profile, active or not. */
export const FRAUD_RISKS: readonly RiskStatus[] = ["SUSPECTED_FRAUD", "CONFIRMED_FRAUD"];
const isFraud = (risk: RiskStatus) => FRAUD_RISKS.includes(risk);

export const isDeactivated = (a: AccountState): boolean => !!a.deletedAt;

/** Active and not suspected of fraud. */
export const canSignIn = (a: AccountState): boolean => !a.deletedAt && !isFraud(a.riskStatus);

/** Can send listings for review and publish their profile. */
export const canPublish = (a: AccountState): boolean => canSignIn(a) && a.riskStatus !== "RESTRICTED";

/** The profile and its listings are kept off the public site. */
export const isHiddenFromSite = (a: AccountState): boolean => !!a.deletedAt || isFraud(a.riskStatus);

/** Statuses that keep a deactivated account's email taken (anything but CLEAR). */
export const keepsEmail = (risk: RiskStatus): boolean => risk !== "CLEAR";

/** Shown after a valid code for an account that can't sign in. */
export const closedAccountMessage = (contactEmail?: string): string =>
  contactEmail
    ? `This account is closed. Contact support at ${contactEmail}.`
    : "This account is closed. Contact Bloom support.";

/** Shown to RESTRICTED accounts and when they try to submit or publish. */
export const restrictedAccountMessage = (contactEmail?: string): string =>
  `Your account is restricted, so you can’t submit listings for review or publish your profile right now.${
    contactEmail ? ` Contact support at ${contactEmail}.` : ""
  }`;

const yyyymmdd = (at: Date) => at.toISOString().slice(0, 10).replace(/-/g, "");

/**
 * The email a deactivated CLEAR account is moved to, so the address is free
 * for a new account: "ada@example.com#deleted-20261210-3f9a". Not an address
 * anyone can sign in with (see isEmail).
 */
export const deletedEmail = (email: string, at: Date, id: string): string =>
  `${email}#deleted-${yyyymmdd(at)}-${id.replace(/[^a-z0-9]/gi, "").slice(0, 4)}`;

/** What replaces an email once personal details are removed. Not an address. */
export const anonymisedEmail = (id: string): string => `#anonymised-${id}`;

// Reasons a provider gives when deleting their own account.
export const SELF_DELETE_REASONS = [
  "No longer running programmes",
  "Too expensive",
  "Didn’t get enough enquiries",
  "Other",
] as const;

export const DELETION_REASON_MAX = 500;
export const RISK_NOTE_MAX = 500;

/** "Too expensive", or "Other: moving abroad" with a comment. */
export const selfDeletionReason = (reason: string, comment: string): string =>
  comment ? `${reason}: ${comment}` : reason;

// How long a deactivated CLEAR account keeps its personal details (NDPA),
// set by staff in the back office.
export const RETENTION_SETTING = "deleted_account_retention_days";
export const DEFAULT_RETENTION_DAYS = 365;
export const RETENTION_DAYS_MAX = 3650;

/** Whole days from 1 to RETENTION_DAYS_MAX, or null. */
export function parseRetentionDays(raw: string): number | null {
  const days = Number(raw.trim());
  return raw.trim() && Number.isInteger(days) && days >= 1 && days <= RETENTION_DAYS_MAX ? days : null;
}

/** Accounts deactivated before this are due for anonymising. */
export const retentionCutoff = (now: Date, days: number): Date => new Date(now.getTime() - days * 86_400_000);

/**
 * Deactivated before the cutoff (retentionCutoff), CLEAR and not done yet.
 * Accounts with any other risk keep their details.
 */
export const isDueForAnonymising = (a: AccountState & { anonymisedAt?: string }, deletedBefore: string): boolean =>
  !!a.deletedAt && a.deletedAt < deletedBefore && a.riskStatus === "CLEAR" && !a.anonymisedAt;

/**
 * A provider with its contact details, documents and name removed. The slug
 * goes too, since it is made from the name.
 */
export const anonymisedProvider = (p: Provider): Provider => ({
  ...p,
  ...ANONYMISED_PROVIDER,
  slug: `deleted-${p.id}`,
});

/** The provider fields cleared when personal details are removed (undefined clears). */
const ANONYMISED_PROVIDER: Partial<ProviderInput> = {
  name: "Deleted provider",
  description: "",
  phone: undefined,
  whatsapp: undefined,
  publicEmail: undefined,
  website: undefined,
  area: undefined,
  experienceSummary: undefined,
  qualifications: undefined,
  logo: undefined,
  cac: undefined,
  safetyPolicy: undefined,
};
