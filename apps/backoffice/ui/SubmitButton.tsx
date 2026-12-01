"use client";

import { useFormStatus } from "react-dom";
import type { ComponentProps } from "react";
import { Button } from "./Button";
import { Spinner } from "./Spinner";

// Disables itself while its form is submitting, and the button that was
// pressed shows a spinner so it's clear something is happening (forms with
// Approve and Reject only spin the one pressed). aria-busy tells assistive tech.
export function SubmitButton({ disabled, children, ...props }: Omit<ComponentProps<typeof Button>, "type">) {
  const { pending, data } = useFormStatus();
  const pressed = pending && (!props.name || data?.get(props.name) === props.value);
  return (
    <Button type="submit" disabled={pending || disabled} aria-busy={pressed || undefined} {...props}>
      {pressed && <Spinner />}
      {children}
    </Button>
  );
}
