import type { PublicFiles } from "@bloom/core";
import { createR2Files, r2ConfigFromEnv } from "./files";

type Env = Record<string, string | undefined>;

// Files here never change once written (a new picture gets a new key), so
// browsers and the CDN may keep them for a year. Removed files are purged.
const PUBLIC_CACHE = "public, max-age=31536000, immutable";

/**
 * The public bucket, served on our own domain through Cloudflare (R2 custom
 * domain), or undefined when R2_PUBLIC_BUCKET and R2_PUBLIC_URL aren't set.
 */
export function r2PublicFilesFromEnv(prefix: string, env: Env = process.env): PublicFiles | undefined {
  const config = r2ConfigFromEnv(env);
  const bucket = env.R2_PUBLIC_BUCKET;
  const baseUrl = env.R2_PUBLIC_URL?.replace(/\/$/, "");
  if (!config || !bucket || !baseUrl) return undefined;
  if (!/^https:\/\//.test(baseUrl))
    throw new Error("R2_PUBLIC_URL must be an https:// address, e.g. https://media.bloom.ng");
  return {
    storage: createR2Files({ ...config, bucket }, prefix, { cacheControl: PUBLIC_CACHE }),
    baseUrl,
    purge: cloudflarePurgeFromEnv(env),
  };
}

/** Only the address is needed to show pictures (What's on at /events). */
export function publicBaseUrlFromEnv(env: Env = process.env): string | undefined {
  return env.R2_PUBLIC_URL?.replace(/\/$/, "") || undefined;
}

// Clears files from Cloudflare's cache by address. Needs an API token with
// "Zone > Cache Purge" on the zone. Without one, removed files can still be
// served from the cache until it expires; nothing links to them any more.
function cloudflarePurgeFromEnv(env: Env): PublicFiles["purge"] {
  const zone = env.CLOUDFLARE_ZONE_ID;
  const token = env.CLOUDFLARE_API_TOKEN;
  if (!zone || !token) return undefined;
  return async (urls) => {
    if (urls.length === 0) return;
    const response = await fetch(`https://api.cloudflare.com/client/v4/zones/${encodeURIComponent(zone)}/purge_cache`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ files: urls }),
    });
    if (!response.ok) throw new Error(`Cloudflare cache purge failed: ${response.status} ${await response.text()}`);
  };
}
