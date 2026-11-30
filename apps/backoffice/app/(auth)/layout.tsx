import type { ReactNode } from "react";

// Signed-out pages draw their own full-screen layout.
export default function AuthLayout({ children }: { children: ReactNode }) {
  return <main>{children}</main>;
}
