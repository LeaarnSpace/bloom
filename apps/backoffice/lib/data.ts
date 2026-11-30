import type { Listing, Provider } from "@bloom/core";
import { services } from "@/services";
import { LISTING_STATUSES, REVIEW_STATUSES } from "./review";

// Admin lists show every status. The ports list by status, so this is one call
// per status, never one per row.

export async function allProviders(): Promise<Provider[]> {
  const groups = await Promise.all(REVIEW_STATUSES.map((s) => services.providers.listByStatus(s)));
  return groups.flat().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function allListings(): Promise<Listing[]> {
  const groups = await Promise.all(LISTING_STATUSES.map((s) => services.listings.listByStatus(s)));
  return groups.flat().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

// Review queues are first come, first served: providers by sign-up time,
// listings by last edit (an edit re-enters the queue). Ties break on id so the
// list and the "next pending" link always agree.
export function queueOrder<T extends { id: string }>(items: T[], at: (item: T) => string): T[] {
  return [...items].sort((a, b) => at(a).localeCompare(at(b)) || a.id.localeCompare(b.id));
}

export function countBy<T>(items: T[], key: (item: T) => string): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const item of items) counts[key(item)] = (counts[key(item)] ?? 0) + 1;
  return counts;
}

// Per-status counts plus "all", for the filter tabs.
export function countByStatus<T extends { status: string }>(items: T[]): Record<string, number> {
  return { ...countBy(items, (i) => i.status), all: items.length };
}

// Case-insensitive match of every word in `query` against the given fields.
export function matchesQuery(query: string | undefined, fields: (string | undefined)[]): boolean {
  const words = query?.toLowerCase().split(/\s+/).filter(Boolean) ?? [];
  if (words.length === 0) return true;
  const haystack = fields.filter(Boolean).join(" ").toLowerCase();
  return words.every((w) => haystack.includes(w));
}

export function firstParam(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" ? value : undefined;
}
