import { describe, expect, it } from "vitest";
import { effectiveRole, roleChangeProblem, type StaffMember } from "./staff";

const member = (email: string, role: StaffMember["role"]): StaffMember => ({
  email,
  name: email,
  role,
  firstSeenAt: "2026-12-01T00:00:00.000Z",
  lastSeenAt: "2026-12-01T00:00:00.000Z",
});

describe("staff roles", () => {
  const fixed = ["owner@learnspace.com.ng"];

  it("treats Super Admins from the environment as Super Admins whatever the directory says", () => {
    expect(effectiveRole(member("owner@learnspace.com.ng", null), fixed)).toBe("super_admin");
    expect(effectiveRole(member("ada@learnspace.com.ng", "admin"), fixed)).toBe("admin");
    expect(effectiveRole(member("new@learnspace.com.ng", null), fixed)).toBeNull();
  });

  it("lets a Super Admin give and remove roles", () => {
    const actor = { email: "boss@learnspace.com.ng", role: "super_admin" as const };
    const target = member("ada@learnspace.com.ng", null);
    expect(roleChangeProblem({ actor, target, role: "admin", fixedSuperAdmins: fixed })).toBeUndefined();
    expect(roleChangeProblem({ actor, target, role: "super_admin", fixedSuperAdmins: fixed })).toBeUndefined();
    expect(roleChangeProblem({ actor, target, role: null, fixedSuperAdmins: fixed })).toBeUndefined();
  });

  it("refuses admins, self-changes and fixed Super Admins", () => {
    const target = member("ada@learnspace.com.ng", "admin");
    expect(
      roleChangeProblem({
        actor: { email: "x@learnspace.com.ng", role: "admin" },
        target,
        role: null,
        fixedSuperAdmins: fixed,
      }),
    ).toMatch(/Only a Super Admin/);
    expect(
      roleChangeProblem({
        actor: { email: target.email, role: "super_admin" },
        target,
        role: null,
        fixedSuperAdmins: fixed,
      }),
    ).toMatch(/your own role/);
    expect(
      roleChangeProblem({
        actor: { email: "boss@learnspace.com.ng", role: "super_admin" },
        target: member("owner@learnspace.com.ng", "super_admin"),
        role: "admin",
        fixedSuperAdmins: fixed,
      }),
    ).toMatch(/SUPER_ADMIN_EMAILS/);
  });
});
