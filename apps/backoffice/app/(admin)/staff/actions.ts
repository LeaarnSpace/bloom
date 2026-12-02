"use server";

import { revalidatePath } from "next/cache";
import { isStaffRole, normalizeStaffEmail, roleChangeProblem } from "@bloom/core";
import { requireSuperAdmin } from "@/lib/auth";
import { env } from "@/lib/env";
import { staffDirectory } from "@/services";

export interface RoleFormState {
  error?: string;
  saved?: boolean;
}

// Gives, changes or removes ("none") a member of staff's role. Super Admins
// only; they can't change their own role or one fixed in SUPER_ADMIN_EMAILS.
export async function setStaffRole(email: string, _state: RoleFormState, formData: FormData): Promise<RoleFormState> {
  const actor = await requireSuperAdmin();
  const value = String(formData.get("role") ?? "");
  const role = value === "none" ? null : isStaffRole(value) ? value : undefined;
  if (role === undefined) return { error: "Choose a role." };
  const staff = staffDirectory();
  const target = await staff.get(normalizeStaffEmail(email));
  if (!target) return { error: "This person hasn’t signed in yet." };
  const problem = roleChangeProblem({ actor, target, role, fixedSuperAdmins: env.superAdmins });
  if (problem) return { error: problem };
  await staff.setRole(target.email, role, actor.email, new Date().toISOString());
  revalidatePath("/staff");
  return { saved: true };
}
