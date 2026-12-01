// Staff sign-in for the back office: Google sign-in with company Workspace
// accounts is the only way in (no codes, no passwords), as in the Learn Space
// booking back office. Apps use this package, never the auth library directly,
// so swapping the library later only touches this package.
//
// Stateless: there is no session table. The session is a signed, encrypted
// cookie, so signing in and every page view work without waking the database.
// The trade-off: a session can't be ended remotely, so it is kept short
// (SESSION_HOURS) and never extended. Someone removed from Workspace loses
// access when it runs out.
import { betterAuth, type BetterAuthPlugin } from "better-auth";

/** Cookie names start with this, keeping staff sessions apart from provider sessions. */
export const STAFF_COOKIE_PREFIX = "bloom-staff";

/** Sign in again after this long, whatever happens in between. */
const SESSION_HOURS = 12;

export interface StaffAuthOptions {
  /** Only addresses on these domains can sign in, e.g. ["learnspace.com.ng"]. */
  allowedDomains: string[];
  /** Missing until GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are set; sign-in is then off. */
  google?: { clientId: string; clientSecret: string };
  /** Framework plugins, e.g. nextCookies(). */
  plugins?: BetterAuthPlugin[];
}

export function isAllowedEmail(email: string | null | undefined, allowedDomains: string[]): boolean {
  const domain = email?.toLowerCase().split("@")[1];
  return Boolean(domain) && allowedDomains.includes(domain!);
}

export function createStaffAuth({ allowedDomains, google, plugins = [] }: StaffAuthOptions) {
  const sessionSeconds = SESSION_HOURS * 60 * 60;
  return betterAuth({
    // The secret (BETTER_AUTH_SECRET) and public address (BETTER_AUTH_URL) come
    // from the environment.
    advanced: { cookiePrefix: STAFF_COOKIE_PREFIX },
    socialProviders: google
      ? {
          google: {
            ...google,
            // Workspace accounts only: Better Auth rejects a sign-in whose
            // verified `hd` (the Workspace that manages the account) doesn't
            // match. A personal Google account made with a company address has
            // no `hd`, so it can't get in. With several domains, "*" accepts
            // any Workspace and validateUserInfo below narrows it to ours.
            hd: allowedDomains.length === 1 ? allowedDomains[0] : "*",
            prompt: "select_account",
          },
        }
      : undefined,
    session: {
      expiresIn: sessionSeconds,
      // Never slide the expiry forward (see the note at the top).
      updateAge: sessionSeconds,
      cookieCache: { enabled: true, strategy: "jwe", maxAge: sessionSeconds, refreshCache: false },
    },
    rateLimit: { enabled: true, window: 60, max: 100 },
    user: {
      // Runs on every sign-in: a company address, in one of our Workspaces.
      validateUserInfo: ({ user, source }) => {
        const workspace = source.oauth?.profile?.hd;
        if (
          !isAllowedEmail(user.email, allowedDomains) ||
          typeof workspace !== "string" ||
          !allowedDomains.includes(workspace.toLowerCase())
        ) {
          return { error: "domain_not_allowed", errorDescription: "Sign in with your company Google account." };
        }
      },
    },
    plugins,
  });
}

export type StaffAuth = ReturnType<typeof createStaffAuth>;
