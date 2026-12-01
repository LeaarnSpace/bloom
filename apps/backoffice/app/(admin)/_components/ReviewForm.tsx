"use client";

import { useActionState } from "react";
import { initialFormState, type FormState } from "@/lib/form";
import { NOTE_MAX } from "@/lib/review";
import { Notice, SubmitButton, TextArea } from "@/ui";
import s from "./review.module.css";

// Approve or reject with a note. The note is required to reject (checked on
// the server; the error is announced and the typed note is kept).
export function ReviewForm({
  action,
  subjectLabel,
  noteHint = "Required when rejecting. The provider sees this note.",
  status,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  subjectLabel: string;
  noteHint?: string;
  /** The current status: its button is shown as done and can't be pressed again. */
  status?: string;
}) {
  const [state, formAction] = useActionState(action, initialFormState);
  return (
    <form key={state.attempt ?? 0} action={formAction} className={s.form}>
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <TextArea
        name="note"
        label={`Note to ${subjectLabel}`}
        hint={noteHint}
        maxLength={NOTE_MAX}
        rows={4}
        defaultValue={state.values?.note}
        error={state.fieldErrors?.note}
      />
      <div className={s.buttons}>
        <SubmitButton name="decision" value="approved" disabled={status === "approved"}>
          {status === "approved" ? "Approved" : "Approve"}
        </SubmitButton>
        <SubmitButton name="decision" value="rejected" variant="danger" disabled={status === "rejected"}>
          {status === "rejected" ? "Rejected" : "Reject"}
        </SubmitButton>
      </div>
    </form>
  );
}
