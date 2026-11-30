import { cache } from "react";
import { AUTO_DESIGN, resolveDesignId } from "@bloom/design-kit";
import { readDesignCookie, writeDesignCookie } from "@bloom/design-kit/next";
import { defaultDesignId, designs, isKnownDesign, seasons } from "./registry";

// Server helpers every Bloom app uses, so the main site and the apps it
// serves (e.g. What's on at /events) always agree on the design.

/** The design id for this request: the visitor's choice, else the season, else the default. */
export const getActiveDesignId = cache(async (): Promise<string> =>
  resolveDesignId({
    cookie: await readDesignCookie(),
    seasons,
    available: designs.map((d) => d.id),
    fallback: defaultDesignId,
  }),
);

// Cached per request so the layout and page resolve the same design once.
export const getActiveDesign = cache(async () => {
  const [id, cookie] = await Promise.all([getActiveDesignId(), readDesignCookie()]);
  const entry = designs.find((d) => d.id === id)!;
  return {
    id,
    selected: cookie === id ? id : AUTO_DESIGN,
    options: designs.map(({ id, label }) => ({ id, label })),
    ui: await entry.load(),
  };
});

/** The design options for a switcher (no design code is loaded). */
export const designOptions = () => designs.map(({ id, label }) => ({ id, label }));

/**
 * Saves the design picked in a switcher form ("design" field: an id or "auto").
 * Call it from a server action, then revalidate the pages.
 */
export async function saveDesignChoice(formData: FormData): Promise<void> {
  const value = String(formData.get("design") ?? AUTO_DESIGN);
  if (value !== AUTO_DESIGN && !isKnownDesign(value)) return;
  await writeDesignCookie(value);
}
