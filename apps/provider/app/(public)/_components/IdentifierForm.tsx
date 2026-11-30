"use client";

import { Alert, TextField, TextLink } from "@bloom/app-ui";
import { useActionState } from "react";
import { SubmitButton } from "@/app/_components/SubmitButton";
import { initialFormState, type FormState } from "@/lib/forms";
import s from "./AuthForms.module.css";

// The auth card for create account (439:9165) and log in (754:13165).
export function IdentifierForm({
  action,
  hint,
  terms,
  switchHref,
  switchText,
  switchLink,
}: {
  action: (prev: FormState, form: FormData) => Promise<FormState>;
  hint: string;
  terms?: string;
  switchHref: string;
  switchText: string;
  switchLink: string;
}) {
  const [state, formAction] = useActionState(action, initialFormState);
  return (
    <form action={formAction} className={s.form} noValidate>
      <TextField
        label="Email or phone number"
        name="identifier"
        type="text"
        inputMode="email"
        autoComplete="username"
        placeholder="you@yourprogramme.com"
        defaultValue={state.values?.identifier}
        error={state.errors?.identifier}
        required
        autoFocus
      />
      <p className={s.small}>{hint}</p>
      {terms && <p className={s.small}>{terms}</p>}
      {state.message && <Alert title={state.message} />}
      <SubmitButton block>Send code</SubmitButton>
      <p className={s.switch}>
        {switchText}&nbsp;&nbsp;
        <TextLink href={switchHref} size="sm">
          {switchLink}
        </TextLink>
      </p>
    </form>
  );
}
