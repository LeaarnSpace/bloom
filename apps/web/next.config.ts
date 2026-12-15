import { nextAppConfig } from "@bloom/next-app";

export default nextAppConfig({
  transpilePackages: [
    "@bloom/core",
    "@bloom/services",
    "@bloom/emails",
    "@bloom/adapters-email",
    "@bloom/brand-icon",
    "@bloom/adapters-memory",
    "@bloom/adapters-r2",
    "@bloom/design-kit",
    "@bloom/designs",
    "@bloom/media",
    "@bloom/next-app",
    "@bloom/tracking",
  ],
});
