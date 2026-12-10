import type { NextConfig } from "next";

type SizeLimit = NonNullable<NonNullable<NextConfig["experimental"]>["serverActions"]>["bodySizeLimit"];

/** What an app adds to the shared config. */
export interface AppConfig {
  /** The workspace packages this app imports (Next compiles them from source). */
  transpilePackages: string[];
  /** Largest server action request body, for apps that upload files (e.g. "6mb"). */
  serverActionsBodyLimit?: SizeLimit;
}

// Basic hardening on every response: no framing by other sites, no MIME
// sniffing, HTTPS only, and only the origin sent to other sites.
const SECURITY_HEADERS = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

/** The Next config every Bloom app shares, plus what the app adds. */
export function nextAppConfig({ transpilePackages, serverActionsBodyLimit }: AppConfig): NextConfig {
  return {
    // Lets a second server or build run beside the main one (e.g. for automated
    // browser checks) without sharing build output.
    distDir: process.env.NEXT_DIST_DIR || ".next",
    transpilePackages,
    ...(serverActionsBodyLimit && { experimental: { serverActions: { bodySizeLimit: serverActionsBodyLimit } } }),
    async headers() {
      return [{ source: "/:path*", headers: SECURITY_HEADERS }];
    },
  };
}
