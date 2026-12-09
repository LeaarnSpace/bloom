"use client";

import { useId, useRef, type ReactNode } from "react";
import { Button, type ButtonSize, type ButtonVariant } from "./Button";
import { SubmitButton } from "./SubmitButton";
import s from "./ConfirmDialog.module.css";

// A button that opens a modal asking for confirmation before submitting
// `action`. Uses the native <dialog>: focus is trapped, Escape cancels, and
// focus returns to the trigger when it closes.
export function ConfirmDialog({
  triggerLabel,
  triggerAriaLabel,
  title,
  children,
  confirmLabel,
  action,
  variant = "danger",
  size,
}: {
  triggerLabel: string;
  /** For screen readers, when the button's text alone ("Remove") isn't enough. */
  triggerAriaLabel?: string;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  action: (formData: FormData) => void | Promise<void>;
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  // Start on Cancel, so pressing Enter straight away never deletes anything.
  const open = () => {
    dialog.current?.showModal();
    cancel.current?.focus();
  };
  const titleId = useId();
  return (
    <>
      <Button variant={variant} size={size} onClick={open} aria-label={triggerAriaLabel}>
        {triggerLabel}
      </Button>
      <dialog ref={dialog} className={s.dialog} aria-labelledby={titleId}>
        {/* Closes once the action is done, for actions that stay on the page
            (one that redirects leaves anyway). */}
        <form
          action={async (formData) => {
            await action(formData);
            dialog.current?.close();
          }}
          className={s.body}
        >
          <h2 id={titleId} className={s.title}>
            {title}
          </h2>
          <div className={s.message}>{children}</div>
          <div className={s.buttons}>
            <SubmitButton variant="danger">{confirmLabel}</SubmitButton>
            <Button ref={cancel} variant="secondary" onClick={() => dialog.current?.close()}>
              Cancel
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
