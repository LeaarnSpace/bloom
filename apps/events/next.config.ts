import type { NextConfig } from "next";
import { BASE_PATH } from "./lib/paths";

// Its own app, served under bloom.ng/events: the main site passes /events/*
// through to it (EVENTS_URL in apps/web), so every route and asset carries the
// prefix. Visitors who open this app's own domain (events.bloom.ng/some-event)
// are sent to the same page on the main site (bloom.ng/events/some-event).
const site = (process.env.SITE_URL || "https://bloom.ng").replace(/\/$/, "");

const config: NextConfig = {
  basePath: BASE_PATH,
  transpilePackages: ["@bloom/core", "@bloom/brand-icon", "@bloom/adapters-r2", "@bloom/design-kit", "@bloom/designs"],
  async redirects() {
    // Only paths outside the prefix: what the main site fetches (/events/...)
    // is served as usual, so the two never loop.
    return [
      { source: "/", destination: `${site}${BASE_PATH}`, basePath: false, permanent: false },
      {
        source: `/:path((?!${BASE_PATH.slice(1)}(?:/|$)).+)`,
        destination: `${site}${BASE_PATH}/:path`,
        basePath: false,
        permanent: false,
      },
    ];
  },
  // Basic hardening on every response: no framing by other sites, no MIME
  // sniffing, HTTPS only, and only the origin sent to other sites.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        ],
      },
    ];
  },
};

export default config;
