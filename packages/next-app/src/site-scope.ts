/**
 * The parts of bloom.ng a change can touch, each one cache tag on the site
 * (apps/web/app/api/revalidate): What's on events, ads, and activities
 * (listings and provider pages).
 */
export const SITE_SCOPES = ["events", "ads", "activities"] as const;
export type SiteScope = (typeof SITE_SCOPES)[number];

const isSiteScope = (value: unknown): value is SiteScope => SITE_SCOPES.includes(value as SiteScope);

/** One scope or several; the request body refreshSite sends carries them as a list. */
export type SiteScopes = SiteScope | readonly SiteScope[];

/** The body refreshSite sends: no body (every scope) when none is given. */
export function scopeBody(scope: SiteScopes | undefined): string | undefined {
  if (scope === undefined) return undefined;
  return JSON.stringify({ scope: [...new Set(typeof scope === "string" ? [scope] : scope)] });
}

/**
 * The scopes a refresh request asks for. Every scope when the body names none
 * or can't be read (older callers send no body), so a bad body never leaves
 * stale pages behind; unknown names in a list are ignored.
 */
export function scopesFromBody(body: string): SiteScope[] {
  try {
    const scope = (JSON.parse(body) as { scope?: unknown }).scope;
    const list = typeof scope === "string" ? [scope] : Array.isArray(scope) ? scope : [];
    const known = [...new Set(list.filter(isSiteScope))];
    return known.length ? known : [...SITE_SCOPES];
  } catch {
    return [...SITE_SCOPES];
  }
}
