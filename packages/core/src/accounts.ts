import {
  anonymisedEmail,
  deletedEmail,
  isHiddenFromSite,
  keepsEmail,
  retentionCutoff,
  type AccountState,
  type RiskStatus,
} from "./account-rules";
import {
  listingPictures,
  listingUploads,
  providerUploads,
  removeUpload,
  syncListingPictures,
  syncPicture,
  syncProviderPictures,
} from "./pictures";
import type { Services } from "./ports";

// Deactivating, reactivating and changing the risk status of provider
// accounts, and removing personal details after the retention period. The one
// way every app does these; the rules are in account-rules.ts.

/** A sign-in account (a row in users) with its deactivation and risk fields. */
export interface Account extends AccountState {
  userId: string;
  email?: string;
  phone?: string;
  providerId?: string;
  /** "self", or the email of the member of staff who deactivated it. */
  deletedBy?: string;
  deletionReason?: string;
  /** The email it had before it was freed (deactivated as CLEAR). */
  originalEmail?: string;
  /** When its personal details were removed. */
  anonymisedAt?: string;
  createdAt: string;
}

/** Fields to change; null clears one. */
export interface AccountChanges {
  email?: string | null;
  phone?: null;
  riskStatus?: RiskStatus;
  deletedAt?: string | null;
  deletedBy?: string | null;
  deletionReason?: string | null;
  originalEmail?: string | null;
  anonymisedAt?: string;
}

/** One line of the risk history: every risk change, deactivation and reactivation. */
export interface RiskLogEntry {
  id: string;
  userId: string;
  fromStatus: RiskStatus;
  toStatus: RiskStatus;
  note?: string;
  /** "self", "retention", or a staff email. */
  changedBy: string;
  changedAt: string;
}

export interface RiskLogLine {
  note?: string;
  changedBy: string;
  at: string;
}

export interface AccountStore {
  get(userId: string): Promise<Account | null>;
  listForProvider(providerId: string): Promise<Account[]>;
  /** The account that signs in with this email now, if any. */
  findByEmail(email: string): Promise<Account | null>;
  /** Newest first. */
  listDeactivated(): Promise<Account[]>;
  /** Every account whose risk status isn't CLEAR (one query, for flags in lists). */
  listFlagged(): Promise<Account[]>;
  /**
   * Saves the changes and adds a line to the risk log in one go. Ends the
   * account's sessions when it can no longer sign in (canSignIn).
   */
  update(userId: string, changes: AccountChanges, log: RiskLogLine): Promise<Account | null>;
  /** For these accounts, newest first. */
  riskLog(userIds: string[]): Promise<RiskLogEntry[]>;
  /** Deactivated before `deletedBefore`, CLEAR and not anonymised yet (one query). */
  dueForAnonymising(deletedBefore: string): Promise<Account[]>;
  retentionDays(): Promise<number>;
  setRetentionDays(days: number, by: string): Promise<void>;
}

type AccountServices = Pick<Services, "accounts" | "providers" | "listings" | "plans" | "files" | "publicFiles">;

/** Who an action is for: a provider (all its accounts) and/or one account. */
export interface AccountTarget {
  providerId?: string;
  userId?: string;
}

async function accountsOf(services: AccountServices, { providerId, userId }: AccountTarget): Promise<Account[]> {
  const [linked, own] = await Promise.all([
    providerId ? services.accounts.listForProvider(providerId) : [],
    userId ? services.accounts.get(userId) : null,
  ]);
  return own && !linked.some((a) => a.userId === own.userId) ? [...linked, own] : linked;
}

// Public copies of the logo and listing pictures follow whether the profile is on the site.
async function syncSitePictures(services: AccountServices, providerId: string, onSite: boolean) {
  const [provider, listings] = await Promise.all([
    services.providers.getById(providerId),
    services.listings.listByProvider(providerId),
  ]);
  if (!provider) return;
  await Promise.all([
    onSite ? syncProviderPictures(services, provider) : syncPicture(services, provider.logo, false),
    ...listings.map((l) =>
      onSite
        ? syncListingPictures(services, l)
        : Promise.all(listingPictures(l).map((p) => syncPicture(services, p, false))),
    ),
  ]);
}

/** Frees the email for a new account: renamed, the original kept aside. */
const freeEmail = (a: Account, now: Date): AccountChanges =>
  a.email && !a.originalEmail ? { email: deletedEmail(a.email, now, a.userId), originalEmail: a.email } : {};

export interface Deactivation {
  reason: string;
  riskStatus: RiskStatus;
  /** "self" or a staff email. */
  by: string;
}

/**
 * Deactivates an account: sessions end, the profile and listings leave the
 * site and the back office's lists, and the plan is cancelled. Nothing is
 * deleted. As CLEAR, the email is freed so it can sign up afresh; with any
 * other risk it stays taken. Returns how many accounts were deactivated.
 */
export async function deactivateAccount(
  services: AccountServices,
  target: AccountTarget,
  { reason, riskStatus, by }: Deactivation,
  now = new Date(),
): Promise<number> {
  const at = now.toISOString();
  const active = (await accountsOf(services, target)).filter((a) => !a.deletedAt);
  for (const a of active) {
    await services.accounts.update(
      a.userId,
      {
        deletedAt: at,
        deletedBy: by,
        deletionReason: reason,
        riskStatus,
        ...(keepsEmail(riskStatus) ? {} : freeEmail(a, now)),
      },
      { note: `Deactivated. ${reason}`, changedBy: by, at },
    );
  }
  if (target.providerId) {
    await services.providers.setDeleted(target.providerId, at);
    await services.plans.clearSubscription(target.providerId);
    await syncSitePictures(services, target.providerId, false);
  }
  return active.length;
}

export type RiskChangeResult =
  | { ok: true; /** A newer account signs in with this one's old email, so it stays free. */ emailInUse?: Account }
  | { ok: false; reason: "no_account" | "unchanged" };

/**
 * Sets the risk status of a provider's accounts, active or deactivated, with a
 * note for the log. On a deactivated account, CLEAR frees the email; going
 * from CLEAR to anything else takes the email back, unless a newer account now
 * uses it (then it says which).
 */
export async function changeRiskStatus(
  services: AccountServices,
  providerId: string,
  { to, note, by }: { to: RiskStatus; note: string; by: string },
  now = new Date(),
): Promise<RiskChangeResult> {
  const accounts = await services.accounts.listForProvider(providerId);
  if (!accounts.length) return { ok: false, reason: "no_account" };
  const changing = accounts.filter((a) => a.riskStatus !== to);
  if (!changing.length) return { ok: false, reason: "unchanged" };

  const at = now.toISOString();
  let emailInUse: Account | undefined;
  for (const a of changing) {
    let email: AccountChanges = {};
    if (a.deletedAt && !a.anonymisedAt) {
      if (!keepsEmail(to)) email = freeEmail(a, now);
      else if (a.originalEmail) {
        const holder = await services.accounts.findByEmail(a.originalEmail);
        if (holder && holder.userId !== a.userId) emailInUse = holder;
        else email = { email: a.originalEmail, originalEmail: null };
      }
    }
    await services.accounts.update(a.userId, { riskStatus: to, ...email }, { note, changedBy: by, at });
  }

  const provider = await services.providers.getById(providerId);
  const wasHidden = isHiddenFromSite({ riskStatus: changing[0]!.riskStatus, deletedAt: provider?.deletedAt });
  const hidden = isHiddenFromSite({ riskStatus: to, deletedAt: provider?.deletedAt });
  if (wasHidden !== hidden) await syncSitePictures(services, providerId, !hidden);
  return { ok: true, emailInUse };
}

export type ReactivationResult =
  | { ok: true }
  | { ok: false; reason: "not_deactivated" | "anonymised" }
  | { ok: false; reason: "email_taken"; holder: Account };

/**
 * Brings a deactivated provider and its accounts back, with their original
 * email. Refused when another account now signs in with that email (it says
 * which) or the personal details were already removed. The plan stays Free.
 */
export async function reactivateAccount(
  services: AccountServices,
  providerId: string,
  by: string,
  now = new Date(),
): Promise<ReactivationResult> {
  const deactivated = (await services.accounts.listForProvider(providerId)).filter((a) => a.deletedAt);
  const provider = await services.providers.getById(providerId);
  if (!provider?.deletedAt) return { ok: false, reason: "not_deactivated" };
  if (deactivated.some((a) => a.anonymisedAt)) return { ok: false, reason: "anonymised" };
  for (const a of deactivated) {
    if (!a.originalEmail) continue;
    const holder = await services.accounts.findByEmail(a.originalEmail);
    if (holder && holder.userId !== a.userId) return { ok: false, reason: "email_taken", holder };
  }

  const at = now.toISOString();
  for (const a of deactivated) {
    await services.accounts.update(
      a.userId,
      {
        deletedAt: null,
        deletedBy: null,
        deletionReason: null,
        originalEmail: null,
        ...(a.originalEmail ? { email: a.originalEmail } : {}),
      },
      { note: "Reactivated.", changedBy: by, at },
    );
  }
  await services.providers.setDeleted(providerId, null);
  const risk = deactivated[0]?.riskStatus ?? "CLEAR";
  if (!isHiddenFromSite({ riskStatus: risk })) await syncSitePictures(services, providerId, true);
  return { ok: true };
}

/**
 * Removes the personal details of CLEAR accounts deactivated longer ago than
 * the retention setting: emails and phone, the provider's contact details and
 * every uploaded file. Rows and the risk log stay. Returns how many accounts.
 */
export async function anonymiseDueAccounts(services: AccountServices, now = new Date()): Promise<number> {
  const days = await services.accounts.retentionDays();
  const due = await services.accounts.dueForAnonymising(retentionCutoff(now, days).toISOString());
  const at = now.toISOString();
  const providerIds = new Set<string>();
  for (const a of due) {
    await services.accounts.update(
      a.userId,
      { email: anonymisedEmail(a.userId), originalEmail: null, phone: null, anonymisedAt: at },
      { note: `Personal details removed after ${days} days.`, changedBy: "retention", at },
    );
    if (a.providerId) providerIds.add(a.providerId);
  }
  for (const id of providerIds) await anonymiseProvider(services, id);
  return due.length;
}

async function anonymiseProvider(services: AccountServices, providerId: string) {
  const [provider, listings] = await Promise.all([
    services.providers.getById(providerId),
    services.listings.listByProvider(providerId),
  ]);
  if (!provider) return;
  await services.providers.anonymise(providerId);
  const withFiles = listings.filter((l) => listingUploads(l).length);
  // Not an edit: approved listings stay approved (listingFilesRemoved).
  await Promise.all(withFiles.map((l) => services.listings.removeFiles(l.id)));
  const files = [...providerUploads(provider), ...withFiles.flatMap(listingUploads)];
  await Promise.all(files.map((f) => removeUpload(services, f)));
}
