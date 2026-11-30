"use client";

import { useFormStatus } from "react-dom";
import type { ComponentProps } from "react";
import { Button } from "./Button";

// Disables itself while its form is submitting. The label stays the same so the
// button never changes size; aria-busy tells assistive tech it is working.
export function SubmitButton({ disabled, ...props }: Omit<ComponentProps<typeof Button>, "type">) {
  const { pending } = useFormStatus();
  return <Button type="submit" disabled={pending || disabled} aria-busy={pending || undefined} {...props} />;
}
