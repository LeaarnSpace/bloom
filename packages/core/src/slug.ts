// No imports here: the database seed script loads this file directly.

/** URL-safe slug from a title, e.g. "Little Splash Saturdays" → "little-splash-saturdays". */
export function slugify(text: string): string {
  return (
    text
      .normalize("NFKD")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "event"
  );
}
