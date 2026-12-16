// What the home page shows. "coming-soon" (default): the launch page, whose
// category cards open as activities arrive. "full": a placeholder search page. Providers and staff sign in
// to their own apps (apps/provider, apps/backoffice), not here.
export type SiteMode = "coming-soon" | "full";

export function siteMode(): SiteMode {
  return process.env.SITE_MODE === "full" ? "full" : "coming-soon";
}
