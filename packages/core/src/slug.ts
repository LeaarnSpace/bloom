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
