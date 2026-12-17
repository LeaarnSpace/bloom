// Cache tags for What's on. The back office calls app/api/revalidate after an
// event or ad changes, which drops every copy tagged with these (the cached
// lookups and the static pages built from them); the time limit is a fallback.
export const EVENTS_TAG = "events";
export const ADS_TAG = "ads";

/** How long a cached lookup is kept without a refresh call (12 hours). */
export const KEEP_SECONDS = 12 * 60 * 60;

/**
 * Ads are kept for an hour. The back office asks for a refresh when an ad
 * changes; if that call doesn't arrive, a removed ad still goes within the hour.
 */
export const ADS_KEEP_SECONDS = 60 * 60;
