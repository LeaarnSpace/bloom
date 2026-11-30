import type { Provider } from "@bloom/core";

// THE UNLOCK SWITCH. While on, every provider sees the app as on Pro: no lock
// tiles, no upgrade prompts, parent details shown, every dashboard block open.
// On by default so the whole app can be reviewed; set PROVIDER_UNLOCK_ALL=0
// (or "false" / "off") to bring back the Free / Pro gating.
export const UNLOCK_ALL = !["0", "false", "off"].includes((process.env.PROVIDER_UNLOCK_ALL ?? "").toLowerCase());

// Whether a provider gets the Pro features. Every plan check goes through here.
export function hasPro(provider: Pick<Provider, "plan"> | null | undefined): boolean {
  return UNLOCK_ALL || provider?.plan === "pro";
}
