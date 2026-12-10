"use client";

import { initialFormState, type FormState } from "@bloom/core";
import { useActionState, useId, useRef, type ReactNode } from "react";
import { Button, type ButtonSize, type ButtonVariant } from "./Button";
import { Notice } from "./Feedback";
import { SubmitButton } from "./SubmitButton";
import s from "./ConfirmDialog.module.css";

// ConfirmDialog with fields: a button opens a modal form whose action can
// refuse with errors, shown in the dialog, which stays open. Fields come from
// `children(state)`, so they can show their error and keep what was typed.
// An action that succeeds should redirect.
export function FormDialog({
  triggerLabel,
  title,
  children,
  confirmLabel,
  action,
  variant = "danger",
  size,
}: {
  triggerLabel: string;
  title: string;
  children: (state: FormState) => ReactNode;
  confirmLabel: string;
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  const [state, formAction] = useActionState(action, initialFormState);
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  // Start on Cancel, so pressing Enter straight away never submits.
  const open = () => {
    dialog.current?.showModal();
    cancel.current?.focus();
  };
  const titleId = useId();
  return (
    <>
      <Button variant={variant} size={size} onClick={open}>
        {triggerLabel}
      </Button>
      <dialog ref={dialog} className={s.dialog} aria-labelledby={titleId}>
        {/* Keyed on failed attempts so the fields refill with what was sent. */}
        <form key={state.attempt ?? 0} action={formAction} noValidate className={s.body}>
          <h2 id={titleId} className={s.title}>
            {title}
          </h2>
          {state.message && <Notice tone="error">{state.message}</Notice>}
          {children(state)}
          <div className={s.buttons}>
            <SubmitButton variant={variant}>{confirmLabel}</SubmitButton>
            <Button ref={cancel} variant="secondary" onClick={() => dialog.current?.close()}>
              Cancel
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
