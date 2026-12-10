import { NextResponse, type NextRequest } from "next/server";
import { hasStaffSessionCookie } from "@bloom/auth-staff/next";
import { LOGIN_PATH } from "@/lib/auth-paths";

// Optimistic check only: no session cookie means straight to sign-in with a
// real 307 (pages stream, so a redirect from inside one is a soft redirect).
// The actual check is requireAdmin() in every page and server action.
export function proxy(request: NextRequest) {
  if (hasStaffSessionCookie(request) || request.headers.has("next-action")) return NextResponse.next();
  return NextResponse.redirect(new URL(LOGIN_PATH, request.url), 307);
}

export const config = {
  // The tab icons are public, so the login page has them too. Cron routes
  // check their own secret (CRON_SECRET).
  matcher: ["/((?!login|api/auth|api/cron|_next/|favicon.ico|icon.png|icon.svg|apple-icon.png).*)"],
};
