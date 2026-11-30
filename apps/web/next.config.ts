import type { NextConfig } from "next";

// What's on is its own app on its own domain (apps/events, events.bloom.ng).
// bloom.ng/events and everything under it redirects there, page for page.
// EVENTS_URL is that address: http://localhost:3903 locally,
// https://events.bloom.ng in production.
const eventsUrl = process.env.EVENTS_URL?.replace(/\/$/, "");

const config: NextConfig = {
  transpilePackages: [
    "@bloom/core",
    "@bloom/services",
    "@bloom/brand-icon",
    "@bloom/adapters-memory",
    "@bloom/design-kit",
    "@bloom/designs",
    "@bloom/tracking",
  ],
  async redirects() {
    if (!eventsUrl) return [];
    // Temporary (307) so browsers don't remember it if the address changes.
    return [
      { source: "/events", destination: `${eventsUrl}/`, permanent: false },
      { source: "/events/:path*", destination: `${eventsUrl}/:path*`, permanent: false },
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
