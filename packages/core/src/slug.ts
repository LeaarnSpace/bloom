// No imports here: the database seed script loads this file directly.

/** URL-safe slug from a title, e.g. "Little Splash Saturdays" → "little-splash-saturdays". */
export function slugify(text: string, fallback = "event"): string {
  return (
    text
      .normalize("NFKD")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || fallback
  );
}

/** `base`, or the first free "base-2", "base-3"… */
export function uniqueSlug(base: string, isTaken: (slug: string) => boolean): string {
  let slug = base;
  for (let n = 2; isTaken(slug); n++) slug = `${base}-${n}`;
  return slug;
}

/** Paths the What's on app uses itself, so no event page can take them. */
export const RESERVED_EVENT_SLUGS: readonly string[] = ["sponsored", "pictures"];

/**
 * An event's slug: its title, then (same title from another organiser) with the
 * organiser's name added, then with a number. Reserved paths count as taken.
 */
export function eventSlug(title: string, organiserName: string, isTaken: (slug: string) => boolean): string {
  const taken = (slug: string) => RESERVED_EVENT_SLUGS.includes(slug) || isTaken(slug);
  const base = slugify(title);
  if (!taken(base)) return base;
  const withOrganiser = `${base}-${slugify(organiserName)}`;
  if (!taken(withOrganiser)) return withOrganiser;
  let n = 2;
  while (taken(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}
