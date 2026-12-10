"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  DELETION_REASON_MAX,
  RISK_EFFECTS,
  RISK_LABELS,
  RISK_NOTE_MAX,
  RISK_STATUSES,
  initialFormState,
  type FormState,
  type RiskStatus,
} from "@bloom/core";
import { FormDialog, Notice, SelectField, SubmitButton, TextArea } from "@/ui";
import type { RiskFormState } from "../actions";
import s from "./account.module.css";

type Action<S> = (state: S, formData: FormData) => Promise<S>;

function RiskSelect({ state, defaultValue, label }: { state: FormState; defaultValue: RiskStatus; label: string }) {
  return (
    <SelectField
      name="riskStatus"
      label={label}
      defaultValue={state.values?.riskStatus ?? defaultValue}
      error={state.errors?.riskStatus}
      hint="Clear frees the email for a new sign-up; any other status keeps it taken."
    >
      {RISK_STATUSES.map((r) => (
        <option key={r} value={r}>
          {RISK_LABELS[r]}: {RISK_EFFECTS[r]}
        </option>
      ))}
    </SelectField>
  );
}

// "Delete provider": deactivates with a reason and a risk status.
export function DeactivateDialog({
  name,
  listings,
  action,
}: {
  name: string;
  listings: number;
  action: Action<FormState>;
}) {
  return (
    <FormDialog triggerLabel="Delete provider" title={`Delete ${name}?`} confirmLabel="Delete provider" action={action}>
      {(state) => (
        <>
          <p className={s.muted}>
            They’re signed out and their profile and {listings === 1 ? "1 listing leave" : `${listings} listings leave`}{" "}
            Bloom straight away. Nothing is deleted: you can find them under Deactivated and reactivate them.
          </p>
          <TextArea
            name="reason"
            label="Reason"
            rows={3}
            maxLength={DELETION_REASON_MAX}
            defaultValue={state.values?.reason}
            error={state.errors?.reason}
            hint="For the team. The provider doesn’t see it."
          />
          <RiskSelect state={state} defaultValue="CLEAR" label="Risk status" />
        </>
      )}
    </FormDialog>
  );
}

function EmailInUse({ email, providerId }: NonNullable<RiskFormState["emailInUse"]>) {
  return providerId ? (
    <Link href={`/providers/${encodeURIComponent(providerId)}`}>See the account using {email}</Link>
  ) : (
    <span>A newer account without a provider profile uses {email}.</span>
  );
}

// Sets the risk status of an active or deactivated account, with a note.
export function RiskForm({ current, action }: { current: RiskStatus; action: Action<RiskFormState> }) {
  const [state, formAction] = useActionState<RiskFormState, FormData>(action, initialFormState);
  return (
    <form key={`${state.attempt ?? 0}-${state.savedAt ?? 0}`} action={formAction} noValidate className={s.form}>
      {state.message && <Notice tone="error">{state.message}</Notice>}
      {state.savedAt && <Notice tone="success">Risk status saved.</Notice>}
      {state.savedAt && state.emailInUse && (
        <Notice tone="info">
          Its old email is now on a newer account, so it stays free. <EmailInUse {...state.emailInUse} />
        </Notice>
      )}
      <RiskSelect state={state} defaultValue={current} label="New risk status" />
      <TextArea
        name="note"
        label="Note"
        rows={2}
        maxLength={RISK_NOTE_MAX}
        defaultValue={state.values?.note}
        error={state.errors?.note}
        hint="Why, for the log. The provider doesn’t see it."
      />
      <div>
        <SubmitButton variant="secondary">Save risk status</SubmitButton>
      </div>
    </form>
  );
}

// Brings a deactivated provider back; says why when it can't.
export function ReactivateForm({ action }: { action: Action<RiskFormState> }) {
  const [state, formAction] = useActionState<RiskFormState, FormData>(action, initialFormState);
  return (
    <form action={formAction} className={s.form}>
      {state.message && (
        <Notice tone="error">
          {state.message} {state.emailInUse && <EmailInUse {...state.emailInUse} />}
        </Notice>
      )}
      <div>
        <SubmitButton>Reactivate</SubmitButton>
      </div>
    </form>
  );
}
