import type { NextConfig } from "next";

// What's on is its own app (apps/events, basePath /events). The main site
// serves it at bloom.ng/events by passing those requests through (Next.js
// "multi-zones"), so visitors only ever see one site. EVENTS_URL is where that
// app runs: http://localhost:3903 locally, its deployment's URL in production.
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
  async rewrites() {
    if (!eventsUrl) return [];
    return [
      { source: "/events", destination: `${eventsUrl}/events` },
      { source: "/events/:path*", destination: `${eventsUrl}/events/:path*` },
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
