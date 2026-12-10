import { env } from "./env";

/**
 * Tells bloom.ng an event or ad changed, so What's on drops its cached copies
 * and shows the change straight away. Never fails the action: if the site can't
 * be reached, its copy runs out by itself within 12 hours.
 */
export async function refreshSiteEvents(): Promise<void> {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) return;
  try {
    const response = await fetch(`${env.siteUrl}/api/revalidate`, {
      method: "POST",
      headers: { Authorization: `Bearer ${secret}` },
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) console.error(`Refreshing the site's events failed: ${response.status}`);
  } catch (error) {
    console.error("Refreshing the site's events failed", error);
  }
}
