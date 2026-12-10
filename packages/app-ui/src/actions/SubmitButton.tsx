"use client";

import { useFormStatus } from "react-dom";
import { Spinner } from "../feedback/Spinner";
import { Button, type ButtonProps } from "./Button";

// A submit button that blocks double submits while its form's action runs.
// The pressed button is marked aria-busy (forms with Approve and Reject only
// mark the one pressed) and, with `spinner`, shows a spinner beside its label.
export function SubmitButton({
  disabled,
  spinner,
  children,
  ...props
}: Omit<ButtonProps, "type"> & { spinner?: boolean }) {
  const { pending, data } = useFormStatus();
  const pressed = pending && (!props.name || data?.get(props.name) === props.value);
  return (
    <Button type="submit" disabled={pending || disabled} aria-busy={pressed || undefined} {...props}>
      {spinner && pressed && <Spinner />}
      {children}
    </Button>
  );
}
