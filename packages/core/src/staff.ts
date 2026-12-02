// Back-office staff and their roles. Anyone with a company Google account can
// sign in, but only staff given a role get in: a Super Admin gives roles on
// the Staff page. Staff are recorded the first time they sign in.

export const STAFF_ROLES = ["super_admin", "admin"] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

export const STAFF_ROLE_LABELS: Record<StaffRole, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
};

export const isStaffRole = (value: unknown): value is StaffRole => STAFF_ROLES.includes(value as StaffRole);

export interface StaffMember {
  /** Lower-cased company email: the member's identity. */
  email: string;
  name: string;
  /** Null: signed in, waiting for a role (no access). */
  role: StaffRole | null;
  /** UTC instants (ISO 8601). */
  firstSeenAt: string;
  lastSeenAt: string;
  /** Who last gave or removed the role, and when. */
  roleSetBy?: string;
  roleSetAt?: string;
}

export interface StaffDirectory {
  get(email: string): Promise<StaffMember | null>;
  /** Everyone who has signed in, newest first. */
  list(): Promise<StaffMember[]>;
  /** Adds the member (no role) or refreshes their name and last sign-in. */
  recordSignIn(input: { email: string; name: string; at: string }): Promise<StaffMember>;
  /** Null removes the role. Returns null if there is no such member. */
  setRole(email: string, role: StaffRole | null, by: string, at: string): Promise<StaffMember | null>;
}

/**
 * The role that counts: Super Admins named in the environment
 * (SUPER_ADMIN_EMAILS) always have it, so the back office can't be locked out;
 * everyone else has the role in the directory.
 */
export function effectiveRole(
  member: Pick<StaffMember, "email" | "role">,
  fixedSuperAdmins: string[],
): StaffRole | null {
  return fixedSuperAdmins.includes(member.email.toLowerCase()) ? "super_admin" : member.role;
}

/** Why a role change isn't allowed, or undefined when it is. */
export function roleChangeProblem(input: {
  actor: { email: string; role: StaffRole | null };
  target: StaffMember;
  role: StaffRole | null;
  fixedSuperAdmins: string[];
}): string | undefined {
  const { actor, target, role, fixedSuperAdmins } = input;
  if (actor.role !== "super_admin") return "Only a Super Admin can change roles.";
  if (actor.email === target.email) return "You can’t change your own role. Ask another Super Admin.";
  if (fixedSuperAdmins.includes(target.email))
    return "This Super Admin is set in the back office’s settings (SUPER_ADMIN_EMAILS) and can’t be changed here.";
  if (role !== null && !isStaffRole(role)) return "Choose a role.";
  return undefined;
}

export const normalizeStaffEmail = (email: string) => email.trim().toLowerCase();
