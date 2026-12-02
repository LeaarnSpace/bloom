import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { isAllowedEmail } from "@bloom/auth-staff";
import { effectiveRole, normalizeStaffEmail, STAFF_ROLE_LABELS, type StaffRole } from "@bloom/core";
import { staffDirectory } from "@/services";
import { LOGIN_PATH, NO_ACCESS_PATH } from "./auth-paths";
import { env } from "./env";
import { staffAuth } from "./staff-auth";

export { LOGIN_PATH, NO_ACCESS_PATH };

/** Someone signed in with a company Google account. No role: no access yet. */
export interface SignedInStaff {
  id: string;
  name: string;
  email: string;
  role: StaffRole | null;
}

/** A member of staff with a role: allowed into the back office. */
export interface Admin extends SignedInStaff {
  role: StaffRole;
}

// How often a page view refreshes "last signed in" (a database write).
const SEEN_REFRESH_MS = 60 * 60 * 1000;

/**
 * The signed-in member of staff and their role, or null. Cached for one
 * request. The role is read from the staff list on every request, so giving
 * or removing a role takes effect straight away, whatever the session cookie.
 * Their first sign-in adds them to the list, waiting for a role.
 */
export const getSignedInStaff = cache(async (): Promise<SignedInStaff | null> => {
  const session = await staffAuth.api.getSession({ headers: await headers() });
  // Checked on every request too, so narrowing ALLOWED_EMAIL_DOMAINS takes effect at once.
  if (!session || !isAllowedEmail(session.user.email, env.allowedDomains)) return null;
  const email = normalizeStaffEmail(session.user.email);
  const name = session.user.name ?? "";
  const staff = staffDirectory();
  let member = await staff.get(email);
  if (!member || (name && member.name !== name) || Date.now() - Date.parse(member.lastSeenAt) > SEEN_REFRESH_MS) {
    member = await staff.recordSignIn({ email, name, at: new Date().toISOString() });
  }
  return { id: session.user.id, name: member.name || name, email, role: effectiveRole(member, env.superAdmins) };
});

/** The signed-in member of staff if they have a role, else null. */
export const getCurrentAdmin = cache(async (): Promise<Admin | null> => {
  const staff = await getSignedInStaff();
  return staff?.role ? { ...staff, role: staff.role } : null;
});

// Call at the top of every page and every server action. Layouts are not
// enough: they don't re-run on client navigations, and actions can be posted
// directly. Signed out: the sign-in page. No role: the "ask for access" page.
export async function requireAdmin(): Promise<Admin> {
  const staff = await getSignedInStaff();
  if (!staff) redirect(LOGIN_PATH);
  if (!staff.role) redirect(NO_ACCESS_PATH);
  return { ...staff, role: staff.role };
}

/** For Super Admin pages and actions (Staff); anyone else gets "not found". */
export async function requireSuperAdmin(): Promise<Admin> {
  const admin = await requireAdmin();
  if (admin.role !== "super_admin") notFound();
  return admin;
}

export function adminLabel(admin: SignedInStaff): string {
  return admin.name || admin.email;
}

export const roleLabel = (role: StaffRole | null) => (role ? STAFF_ROLE_LABELS[role] : "No access");
