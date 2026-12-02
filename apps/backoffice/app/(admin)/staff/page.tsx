import type { Metadata } from "next";
import { effectiveRole, STAFF_ROLE_LABELS, type StaffMember, type StaffRole } from "@bloom/core";
import { requireSuperAdmin } from "@/lib/auth";
import { env } from "@/lib/env";
import { formatDateTime } from "@/lib/format";
import { staffDirectory } from "@/services";
import { Badge, type BadgeTone, Card, type Column, DataTable, EmptyState, Notice, PageBody, PageHeader } from "@/ui";
import { setStaffRole } from "./actions";
import { RoleForm } from "./RoleForm";
import s from "./staff.module.css";

export const metadata: Metadata = { title: "Staff · Bloom back office" };

const ROLE_TONE: Record<StaffRole, BadgeTone> = { super_admin: "purple", admin: "blue" };

interface Row extends StaffMember {
  /** The role that counts (Super Admins from SUPER_ADMIN_EMAILS always have it). */
  access: StaffRole | null;
  fixed: boolean;
  you: boolean;
}

// Super Admins only: everyone who has signed in, and their role. New people
// arrive here with no access and wait for a role.
export default async function StaffPage() {
  const admin = await requireSuperAdmin();
  const rows: Row[] = (await staffDirectory().list()).map((m) => ({
    ...m,
    access: effectiveRole(m, env.superAdmins),
    fixed: env.superAdmins.includes(m.email),
    you: m.email === admin.email,
  }));
  const waiting = rows.filter((r) => !r.access).length;

  const columns: Column<Row>[] = [
    {
      header: "Person",
      cell: (r) => (
        <span className={s.person}>
          <span className={s.name}>
            {r.name || r.email}
            {r.you && <span className={s.you}> (you)</span>}
          </span>
          <span className={s.email}>{r.email}</span>
        </span>
      ),
    },
    {
      header: "Role",
      cell: (r) =>
        r.access ? (
          <Badge tone={ROLE_TONE[r.access]}>{STAFF_ROLE_LABELS[r.access]}</Badge>
        ) : (
          <Badge tone="yellow">Waiting for a role</Badge>
        ),
    },
    { header: "Last signed in", cell: (r) => <span className={s.date}>{formatDateTime(r.lastSeenAt)}</span> },
    {
      header: "Change role",
      cell: (r) =>
        r.fixed ? (
          <span className={s.hint}>Set in settings</span>
        ) : r.you ? (
          <span className={s.hint}>Ask another Super Admin</span>
        ) : (
          <RoleForm email={r.email} name={r.name || r.email} role={r.access} save={setStaffRole.bind(null, r.email)} />
        ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Staff"
        title="Staff and roles"
        description="Everyone who has signed in with a company Google account. Admins can use the whole back office; Super Admins can also give and remove roles here."
      />
      <PageBody>
        {waiting > 0 && (
          <Notice>
            {waiting === 1 ? "1 person is" : `${waiting} people are`} waiting for a role. They can’t use the back office
            until you give them one.
          </Notice>
        )}
        <Card>
          {rows.length ? (
            <DataTable caption="Staff" captionHidden columns={columns} rows={rows} rowKey={(r) => r.email} />
          ) : (
            <EmptyState title="No staff yet">People appear here after they first sign in.</EmptyState>
          )}
        </Card>
      </PageBody>
    </>
  );
}
