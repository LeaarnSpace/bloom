"use client";

import { useActionState } from "react";
import { STAFF_ROLE_LABELS, STAFF_ROLES, type StaffRole } from "@bloom/core";
import { SubmitButton } from "@/ui";
import type { RoleFormState } from "./actions";
import s from "./staff.module.css";

type Shown = RoleFormState & { shown?: string; saves?: number };

// One person's role: pick and save. The button spins while saving and the
// result ("Saved" or why not) shows beside it.
export function RoleForm({
  email,
  name,
  role,
  save,
}: {
  email: string;
  name: string;
  role: StaffRole | null;
  /** setStaffRole bound to this person's email. */
  save: (state: RoleFormState, formData: FormData) => Promise<RoleFormState>;
}) {
  // React resets a form after its action, back to the values it was first
  // drawn with. So the picker is drawn afresh after each save (key), starting
  // from the role just saved, or the current one if the change was refused.
  const id = `role-${email}`;
  const current = role ?? "none";
  const [state, action] = useActionState(async (previous: Shown, formData: FormData): Promise<Shown> => {
    const result = await save(previous, formData);
    const chosen = String(formData.get("role") ?? current);
    return { ...result, shown: result.error ? current : chosen, saves: (previous.saves ?? 0) + 1 };
  }, {});
  return (
    <form action={action} className={s.roleForm}>
      <label htmlFor={id} className="visually-hidden">
        Role for {name}
      </label>
      <select key={state.saves ?? 0} id={id} name="role" defaultValue={state.shown ?? current} className={s.select}>
        <option value="none">No access</option>
        {STAFF_ROLES.map((r) => (
          <option key={r} value={r}>
            {STAFF_ROLE_LABELS[r]}
          </option>
        ))}
      </select>
      <SubmitButton size="sm" variant="secondary">
        Save
      </SubmitButton>
      <span role="status" className={state.error ? s.error : s.saved}>
        {state.error ?? (state.saved ? "Saved" : "")}
      </span>
    </form>
  );
}
