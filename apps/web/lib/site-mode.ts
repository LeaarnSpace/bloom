// "coming-soon" (default): only the pre-launch page is public; other public
// pages redirect to "/". "full": the whole site. Providers and staff sign in
// to their own apps (apps/provider, apps/backoffice), not here.
export type SiteMode = "coming-soon" | "full";

export function siteMode(): SiteMode {
  return process.env.SITE_MODE === "full" ? "full" : "coming-soon";
}
