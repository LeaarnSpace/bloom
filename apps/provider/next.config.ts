import type { NextConfig } from "next";

const config: NextConfig = {
  // Lets a second dev server run beside the main one (e.g. for automated
  // browser checks) without sharing build output.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  transpilePackages: [
    "@bloom/core",
    "@bloom/services",
    "@bloom/emails",
    "@bloom/adapters-email",
    "@bloom/brand-icon",
    "@bloom/adapters-r2",
    "@bloom/adapters-memory",
    "@bloom/app-ui",
    "@bloom/media",
  ],
  experimental: {
    // Document and image uploads go through server actions (core MAX_UPLOAD_BYTES
    // is 5 MB; the rest is form overhead).
    serverActions: { bodySizeLimit: "6mb" },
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
