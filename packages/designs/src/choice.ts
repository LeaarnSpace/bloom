import { cache } from "react";
import { AUTO_DESIGN, resolveDesignId, type DesignOption } from "@bloom/design-kit";
import { readDesignCookie, writeDesignCookie } from "@bloom/design-kit/next";
import { defaultDesignId, designOptions as catalogue, isKnownDesign, seasons, type DesignId } from "./catalogue";

// The visitor's design choice (the bloom-design cookie), for every Bloom app.
// Loads no design code, so apps that only switch designs can use it.

/** The design id for this request: the visitor's choice, else the season, else the default. */
export const getActiveDesignId = cache(async (): Promise<DesignId> => {
  const id = resolveDesignId({
    cookie: await readDesignCookie(),
    seasons,
    available: catalogue.map((d) => d.id),
    fallback: defaultDesignId,
  });
  return isKnownDesign(id) ? id : defaultDesignId;
});

/** The design options for a switcher. */
export const designOptions = (): DesignOption[] => catalogue.map(({ id, label }) => ({ id, label }));

/**
 * Saves the design picked in a switcher form ("design" field: an id or "auto").
 * Call it from a server action, then refresh the page.
 */
export async function saveDesignChoice(formData: FormData): Promise<void> {
  const value = String(formData.get("design") ?? AUTO_DESIGN);
  if (value !== AUTO_DESIGN && !isKnownDesign(value)) return;
  await writeDesignCookie(value);
}

export type { DesignId };
