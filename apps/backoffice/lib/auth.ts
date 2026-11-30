import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { isAllowedEmail } from "@bloom/auth-staff";
import { LOGIN_PATH } from "./auth-paths";
import { env } from "./env";
import { staffAuth } from "./staff-auth";

export { LOGIN_PATH };

/** A signed-in member of staff. Everyone with a company Google account is an admin. */
export interface Admin {
  id: string;
  name: string;
  email: string;
}

/** The signed-in admin, or null. Cached for the length of one request. */
export const getCurrentAdmin = cache(async (): Promise<Admin | null> => {
  const session = await staffAuth.api.getSession({ headers: await headers() });
  // Checked on every request too, so narrowing ALLOWED_EMAIL_DOMAINS takes effect at once.
  if (!session || !isAllowedEmail(session.user.email, env.allowedDomains)) return null;
  return { id: session.user.id, name: session.user.name, email: session.user.email.toLowerCase() };
});

// Call at the top of every page and every server action. Layouts are not
// enough: they don't re-run on client navigations, and actions can be posted
// directly.
export async function requireAdmin(): Promise<Admin> {
  const admin = await getCurrentAdmin();
  if (!admin) redirect(LOGIN_PATH);
  return admin;
}

export function adminLabel(admin: Admin): string {
  return admin.name || admin.email;
}
