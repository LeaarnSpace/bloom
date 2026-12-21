import { nextAppConfig } from "@bloom/next-app";

export default nextAppConfig({
  transpilePackages: [
    "@bloom/core",
    "@bloom/services",
    "@bloom/emails",
    "@bloom/adapters-email",
    "@bloom/brand-icon",
    "@bloom/adapters-r2",
    "@bloom/adapters-memory",
    "@bloom/app-ui",
    "@bloom/design-kit",
    "@bloom/designs",
    "@bloom/media",
    "@bloom/next-app",
  ],
  // Document and image uploads go through server actions (core MAX_UPLOAD_BYTES
  // is 5 MB; the rest is form overhead).
  serverActionsBodyLimit: "6mb",
});
