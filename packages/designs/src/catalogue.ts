import type { DesignOption, SeasonRule } from "@bloom/design-kit";

// The designs every Bloom app can show, without their code: apps that only
// switch designs (the provider app) read this, not the registry, so they never
// build the home page designs.
export const designOptions = [
  { id: "warm", label: "Warm" },
  { id: "clean", label: "Clean" },
] as const satisfies readonly DesignOption[];

export type DesignId = (typeof designOptions)[number]["id"];

// Shown when the visitor has no cookie and no season is active.
export const defaultDesignId: DesignId = "clean";

// Shown to everyone whose cookie is unset or "auto" while the range is active (Lagos time).
// Format "MM-DD" (every year) or "YYYY-MM-DD". Example:
//   { design: "warm", start: "12-15", end: "01-05" }
export const seasons: SeasonRule[] = [];

export function isKnownDesign(id: string): id is DesignId {
  return designOptions.some((d) => d.id === id);
}
