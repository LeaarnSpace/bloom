// Next.js glue, so apps don't depend on the auth library directly.
import type { NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { nextCookies, toNextJsHandler } from "better-auth/next-js";
import { STAFF_COOKIE_PREFIX } from "./index";

export { nextCookies, toNextJsHandler };

/** Cheap check for a staff session cookie, for the proxy. Pages still verify the session. */
export const hasStaffSessionCookie = (request: NextRequest): boolean =>
  Boolean(getSessionCookie(request, { cookiePrefix: STAFF_COOKIE_PREFIX }));
