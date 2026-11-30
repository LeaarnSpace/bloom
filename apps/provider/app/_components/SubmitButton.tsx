"use client";

import { useFormStatus } from "react-dom";
import { Button, type ButtonProps } from "@bloom/app-ui";

// Lives in the app (not app-ui) because app-ui does not depend on react-dom.
// A submit button that blocks double submits while its form's action runs.
// The label stays the same, so nothing shifts while pending.
export function SubmitButton({ disabled, ...props }: Omit<ButtonProps, "type">) {
  const { pending } = useFormStatus();
  return <Button {...props} type="submit" disabled={disabled || pending} aria-busy={pending || undefined} />;
}
