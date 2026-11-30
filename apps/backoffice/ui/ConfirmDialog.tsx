"use client";

import { useRef, type ReactNode } from "react";
import { Button, type ButtonVariant } from "./Button";
import { SubmitButton } from "./SubmitButton";
import s from "./ConfirmDialog.module.css";

// A button that opens a modal asking for confirmation before submitting
// `action`. Uses the native <dialog>: focus is trapped, Escape cancels, and
// focus returns to the trigger when it closes.
export function ConfirmDialog({
  triggerLabel,
  title,
  children,
  confirmLabel,
  action,
  variant = "danger",
}: {
  triggerLabel: string;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  action: (formData: FormData) => void | Promise<void>;
  variant?: ButtonVariant;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  // Start on Cancel, so pressing Enter straight away never deletes anything.
  const open = () => {
    dialog.current?.showModal();
    cancel.current?.focus();
  };
  const titleId = `${triggerLabel.replace(/\W+/g, "-").toLowerCase()}-title`;
  return (
    <>
      <Button variant={variant} onClick={open}>
        {triggerLabel}
      </Button>
      <dialog ref={dialog} className={s.dialog} aria-labelledby={titleId}>
        <form action={action} className={s.body}>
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
