"use client";

import {
  Alert,
  ButtonLink,
  ButtonRow,
  Card,
  FieldRow,
  FormHint,
  SelectField,
  TextAreaField,
  TextField,
  type SelectOptions,
} from "@bloom/app-ui";
import Link from "next/link";
import { useActionState } from "react";
import { SubmitButton } from "@/app/_components/SubmitButton";
import { useFormVersion } from "@/app/_components/useFormVersion";
import f from "@/app/_components/formParts.module.css";
import { initialFormState, type FormState } from "@/lib/forms";
import s from "./enquiries.module.css";

type Action = (prev: FormState, form: FormData) => Promise<FormState>;

// Quick actions and reply box (439:9627). Quick actions send the saved file
// with a short line; anything typed in the box goes with it.
export function ReplyForm({
  action,
  parentName,
  trialHref,
  canSendSafety,
  canSendPrice,
}: {
  action: Action;
  parentName: string;
  trialHref?: string;
  canSendSafety: boolean;
  canSendPrice: boolean;
}) {
  const [state, formAction] = useActionState(action, initialFormState);
  const version = useFormVersion(state);
  return (
    <form key={version} action={formAction} className={s.compose}>
      <div className={s.quick}>
        <span className={s.quickLabel}>QUICK ACTIONS</span>
        {canSendSafety && (
          <button type="submit" name="intent" value="send-safety" className={s.quickChip}>
            Send safety policy
          </button>
        )}
        {canSendPrice && (
          <button type="submit" name="intent" value="send-price" className={s.quickChip}>
            Send price list
          </button>
        )}
        {trialHref && (
          <Link href={trialHref} className={s.quickChip}>
            Send trial details
          </Link>
        )}
      </div>
      <div className={s.replyRow}>
        <div>
          <label htmlFor="reply-body" className="visually-hidden">
            Reply to {parentName}
          </label>
          <textarea
            id="reply-body"
            name="body"
            rows={1}
            maxLength={1000}
            className={s.replyInput}
            placeholder={`Reply to ${parentName}…`}
            defaultValue={state.values?.body}
            aria-invalid={state.errors?.body ? true : undefined}
            aria-describedby={state.errors?.body ? "reply-error" : undefined}
          />
          {state.errors?.body && (
            <p id="reply-error" className={f.error} role="alert">
              {state.errors.body}
            </p>
          )}
        </div>
        <SubmitButton name="intent" value="send">
          Send
        </SubmitButton>
      </div>
      {state.message && <Alert title={state.message} />}
    </form>
  );
}

export interface TrialValues {
  date: string;
  startTime: string;
  durationMinutes: string;
  venue: string;
  whatToBring: string;
}

// Figma 439:9664 "Trial details form".
export function TrialForm({
  action,
  initial,
  parentName,
  cancelHref,
  options,
}: {
  action: Action;
  initial: TrialValues;
  parentName: string;
  cancelHref: string;
  options: { times: SelectOptions; durations: SelectOptions };
}) {
  const [state, formAction] = useActionState(action, initialFormState);
  const version = useFormVersion(state);
  const v = { ...initial, ...state.values } as TrialValues;
  const e = state.errors ?? {};
  return (
    <Card key={version} variant="form" as="form" action={formAction} noValidate>
      <FieldRow columns={3}>
        <TextField label="Trial date" name="date" type="date" defaultValue={v.date} error={e.date} />
        <SelectField
          label="Start time"
          name="startTime"
          defaultValue={v.startTime}
          error={e.startTime}
          options={options.times}
          placeholder="Choose"
        />
        <SelectField
          label="Duration"
          name="durationMinutes"
          defaultValue={v.durationMinutes}
          error={e.durationMinutes}
          options={options.durations}
          placeholder="Choose"
        />
      </FieldRow>
      <TextField label="Venue" name="venue" defaultValue={v.venue} error={e.venue} maxLength={160} />
      <TextAreaField
        label="What to bring"
        name="whatToBring"
        defaultValue={v.whatToBring}
        error={e.whatToBring}
        maxLength={300}
      />
      <div className={s.feeRow}>
        <div>
          <p className={s.feeTitle}>Trial fee</p>
          <p className={s.feeNote}>Agreed directly with the parent. Bloom does not take payment.</p>
        </div>
        <span className={s.feeValue}>Free</span>
      </div>
      {state.message && <Alert title={state.message} />}
      <ButtonRow>
        <SubmitButton>Send trial details to {parentName}</SubmitButton>
        <ButtonLink href={cancelHref} variant="secondary">
          Cancel
        </ButtonLink>
      </ButtonRow>
    </Card>
  );
}

// Figma 439:9710 "Option follow-up".
export function FollowUpForm({
  action,
  parentName,
  defaultBody,
}: {
  action: Action;
  parentName: string;
  defaultBody: string;
}) {
  const [state, formAction] = useActionState(action, initialFormState);
  const version = useFormVersion(state);
  return (
    <form key={version} action={formAction} noValidate className={s.stack}>
      <TextAreaField
        label={`Message to ${parentName}`}
        name="body"
        defaultValue={state.values?.body ?? defaultBody}
        error={state.errors?.body}
        maxLength={1000}
      />
      <FormHint>We limit follow-ups to one per enquiry, so parents are never pressured.</FormHint>
      {state.message && <Alert title={state.message} />}
      <div>
        <SubmitButton>Send follow-up</SubmitButton>
      </div>
    </form>
  );
}
