"use client";

import { Alert, ButtonLink, ButtonRow, TextField } from "@bloom/app-ui";
import { useActionState } from "react";
import { SubmitButton } from "@/app/_components/SubmitButton";
import f from "@/app/_components/formParts.module.css";
import { initialFormState, type FormState } from "@/lib/forms";
import s from "./account.module.css";

type Action = (prev: FormState, form: FormData) => Promise<FormState>;

// New sign-in email; a code is sent to it before anything changes. "Add"
// is for an older account that signed in with a phone and has no email yet.
export function ChangeIdentifierForm({ action, adding = false }: { action: Action; adding?: boolean }) {
  const [state, formAction] = useActionState(action, initialFormState);
  return (
    <form action={formAction} noValidate className={s.form}>
      <TextField
        label={adding ? "Email address" : "New email address"}
        name="identifier"
        type="email"
        defaultValue={state.values?.identifier}
        error={state.errors?.identifier}
        hint="We will email you a 6-digit code to confirm it is yours."
        autoComplete="email"
      />
      {state.message && <Alert title={state.message} />}
      <div>
        <SubmitButton>Send code</SubmitButton>
      </div>
    </form>
  );
}

export function DeleteAccountForm({ action }: { action: Action }) {
  const [state, formAction] = useActionState(action, initialFormState);
  const error = state.errors?.confirm;
  return (
    <form action={formAction} noValidate className={s.form}>
      <label className={s.confirm}>
        <input
          type="checkbox"
          name="confirm"
          value="yes"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "confirm-error" : undefined}
        />
        <span>I understand that my profile, listings and enquiries will be deleted for good.</span>
      </label>
      {error && (
        <p id="confirm-error" className={f.error} role="alert">
          {error}
        </p>
      )}
      <ButtonRow>
        <SubmitButton variant="danger">Delete my account</SubmitButton>
        <ButtonLink href="/account" variant="secondary">
          Keep my account
        </ButtonLink>
      </ButtonRow>
    </form>
  );
}
