import { iconLinks } from "@bloom/brand-icon";
import "@bloom/app-ui/tokens.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { manrope } from "@bloom/next-app/fonts";

export const metadata: Metadata = {
  icons: iconLinks(),
  title: { default: "Bloom for providers", template: "%s · Bloom for providers" },
  description: "List your children's programmes on Bloom, get verified and answer parents' enquiries.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-NG" className={manrope.variable}>
      <body>{children}</body>
    </html>
  );
}
