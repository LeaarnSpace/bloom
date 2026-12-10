"use client";

import { SubmitButton as KitSubmitButton, type ButtonProps } from "@bloom/app-ui";
import { VARIANT, type ButtonVariant } from "./Button";

// The shared submit button in the back-office look; the pressed one spins.
export function SubmitButton({
  variant = "primary",
  ...props
}: { variant?: ButtonVariant } & Omit<ButtonProps, "type" | "variant" | "density">) {
  return <KitSubmitButton density="compact" variant={VARIANT[variant]} spinner {...props} />;
}
