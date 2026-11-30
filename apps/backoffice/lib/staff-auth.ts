import { createStaffAuth } from "@bloom/auth-staff";
import { nextCookies } from "@bloom/auth-staff/next";
import { env } from "./env";

// Server-side sign-in (Google Workspace only). nextCookies lets server actions
// such as sign-out set and clear the session cookie.
export const staffAuth = createStaffAuth({
  allowedDomains: env.allowedDomains,
  google: env.google,
  plugins: [nextCookies()],
});
