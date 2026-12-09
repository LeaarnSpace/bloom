import type { NextConfig } from "next";

const config: NextConfig = {
  transpilePackages: [
    "@bloom/core",
    "@bloom/services",
    "@bloom/emails",
    "@bloom/adapters-email",
    "@bloom/brand-icon",
    "@bloom/adapters-r2",
    "@bloom/media",
    "@bloom/adapters-memory",
    "@bloom/app-ui",
    "@bloom/auth-staff",
  ],
  // Ad pictures are uploaded through a server action (up to 3 MB, see AD_IMAGE_MAX_BYTES).
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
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
