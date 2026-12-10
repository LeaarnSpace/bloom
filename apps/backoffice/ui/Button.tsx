import {
  Button as KitButton,
  ButtonLink as KitButtonLink,
  type ButtonLinkProps,
  type ButtonProps,
  type ButtonVariant as KitVariant,
} from "@bloom/app-ui";

// The shared kit's buttons in their compact (back-office) density. Danger is
// a red outline here, since red fills read as alarming on dense admin pages.
export type ButtonVariant = "primary" | "secondary" | "danger" | "link";
export type { ButtonSize } from "@bloom/app-ui";

export const VARIANT: Record<ButtonVariant, KitVariant> = {
  primary: "primary",
  secondary: "secondary",
  danger: "danger-outline",
  link: "link",
};

type Look = { variant?: ButtonVariant };

export function Button({ variant = "primary", ...props }: Look & Omit<ButtonProps, "variant" | "density">) {
  return <KitButton density="compact" variant={VARIANT[variant]} {...props} />;
}

export function ButtonLink({ variant = "primary", ...props }: Look & Omit<ButtonLinkProps, "variant" | "density">) {
  return <KitButtonLink density="compact" variant={VARIANT[variant]} {...props} />;
}
