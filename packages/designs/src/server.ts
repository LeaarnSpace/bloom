import { cache } from "react";
import { AUTO_DESIGN } from "@bloom/design-kit";
import { readDesignCookie } from "@bloom/design-kit/next";
import { getActiveDesignId } from "./choice";
import { designs } from "./registry";

// Server helpers every Bloom app uses, so the main site and its sections
// (e.g. What's on at /events) always agree on the design.
export { designOptions, getActiveDesignId, saveDesignChoice, type DesignId } from "./choice";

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
