"use client";

import { useActionState, type ReactNode } from "react";
import { initialFormState, type FormState } from "@bloom/core";
import { ButtonLink, Notice, SubmitButton } from "@/ui";
import s from "./forms.module.css";

type Save = (state: FormState, formData: FormData) => Promise<FormState>;

// The state behind a full-page admin form (provider, listing, event, ad).
// `value` gives a field's starting text: after a failed submit what was typed,
// otherwise the saved record's value.
export function useAdminForm(action: Save) {
  const [state, formAction] = useActionState(action, initialFormState);
  const typed = state.values;
  const value = (name: string, saved?: string | number | null) =>
    typed ? typed[name] : saved == null ? undefined : String(saved);
  return { state, formAction, errors: state.errors ?? {}, value };
}

// The form around those fields: why it failed at the top, then save and
// cancel. A new attempt redraws the fields with what was sent.
export function AdminForm({
  state,
  action,
  submitLabel,
  cancelHref,
  children,
}: {
  state: FormState;
  action: (formData: FormData) => void;
  submitLabel: string;
  cancelHref: string;
  children: ReactNode;
}) {
  return (
    <form key={state.attempt ?? 0} action={action} className={s.form} noValidate>
      {state.message && <Notice tone="error">{state.message}</Notice>}
      {children}
      <div className={s.buttons}>
        <SubmitButton>{submitLabel}</SubmitButton>
        <ButtonLink href={cancelHref} variant="secondary">
          Cancel
        </ButtonLink>
      </div>
    </form>
  );
}
