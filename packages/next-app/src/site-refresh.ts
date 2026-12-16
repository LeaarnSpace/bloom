import { after } from "next/server";

/**
 * Tells bloom.ng an event, ad, listing or provider changed, so it drops its
 * cached copies and shows the change straight away. Runs after the response,
 * so it neither slows nor fails the action that calls it (even one that ends
 * in a redirect). If the site can't be reached, its copies run out by
 * themselves (events within 12 hours, the rest within one). Does nothing
 * without REVALIDATE_SECRET.
 */
export function refreshSite(): void {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) return;
  const siteUrl = (process.env.SITE_URL || "https://bloom.ng").replace(/\/$/, "");
  after(async () => {
    try {
      const response = await fetch(`${siteUrl}/api/revalidate`, {
        method: "POST",
        headers: { Authorization: `Bearer ${secret}` },
        signal: AbortSignal.timeout(3000),
      });
      if (!response.ok) console.error(`Refreshing the site failed: ${response.status}`);
    } catch (error) {
      console.error("Refreshing the site failed", error);
    }
  });
}
