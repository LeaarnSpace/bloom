import type { NextConfig } from "next";
import { BASE_PATH } from "./lib/paths";

// Its own app, served under bloom.ng/events: the main site sends /events/*
// here, so every route and asset carries the prefix.

const config: NextConfig = {
  basePath: BASE_PATH,
  transpilePackages: ["@bloom/core", "@bloom/brand-icon", "@bloom/adapters-r2", "@bloom/design-kit", "@bloom/designs"],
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
