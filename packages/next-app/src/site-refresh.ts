import { after } from "next/server";
import { scopeBody, type SiteScopes } from "./site-scope";

export { SITE_SCOPES, type SiteScope, type SiteScopes } from "./site-scope";

/**
 * Tells bloom.ng an event, ad, listing or provider changed, so it drops its
 * cached copies and shows the change straight away. `scope` names what changed
 * ("events", "ads", "activities", or a list), so only those copies go; without
 * it every copy goes. Runs after the response, so it neither slows nor fails
 * the action that calls it (even one that ends in a redirect). If the site
 * can't be reached, its copies run out by themselves (events within 12 hours,
 * the rest within one). Does nothing without REVALIDATE_SECRET.
 */
export function refreshSite(scope?: SiteScopes): void {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) return;
  const siteUrl = (process.env.SITE_URL || "https://bloom.ng").replace(/\/$/, "");
  const body = scopeBody(scope);
  after(async () => {
    try {
      const response = await fetch(`${siteUrl}/api/revalidate`, {
        method: "POST",
        headers: { Authorization: `Bearer ${secret}`, ...(body && { "Content-Type": "application/json" }) },
        body,
        signal: AbortSignal.timeout(3000),
      });
      if (!response.ok) console.error(`Refreshing the site failed: ${response.status}`);
    } catch (error) {
      console.error("Refreshing the site failed", error);
    }
  });
}
