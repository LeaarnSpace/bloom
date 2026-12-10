import { nextAppConfig } from "@bloom/next-app";

export default nextAppConfig({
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
    "@bloom/next-app",
  ],
  // Ad pictures are uploaded through a server action (up to 3 MB, see AD_IMAGE_MAX_BYTES).
  serverActionsBodyLimit: "4mb",
});
