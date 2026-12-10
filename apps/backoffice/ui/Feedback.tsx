import { Alert, EmptyState as KitEmptyState } from "@bloom/app-ui";
import type { ComponentProps, ReactNode } from "react";

// The shared Alert as a bar. Errors are announced immediately (role=alert); success and info politely.
export function Notice({ tone = "info", children }: { tone?: "info" | "success" | "error"; children: ReactNode }) {
  return (
    <Alert tone={tone} variant="bar">
      {children}
    </Alert>
  );
}

// The shared empty state in its compact look.
export function EmptyState(props: Omit<ComponentProps<typeof KitEmptyState>, "density">) {
  return <KitEmptyState density="compact" {...props} />;
}
