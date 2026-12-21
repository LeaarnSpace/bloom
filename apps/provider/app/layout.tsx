import { iconLinks } from "@bloom/brand-icon";
import "@bloom/app-ui/tokens.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { cx } from "@bloom/core";
import { manrope } from "@bloom/next-app/fonts";
import { designClass, getDesign } from "./_shell/design";

export const metadata: Metadata = {
  icons: iconLinks(),
  title: { default: "Bloom for providers", template: "%s · Bloom for providers" },
  description: "List your children's programmes on Bloom, get verified and answer parents' enquiries.",
};

// The visitor's design (clean or warm) sets the design tokens on <html>.
export default async function RootLayout({ children }: { children: ReactNode }) {
  const design = await getDesign();
  return (
    <html lang="en-NG" className={cx(manrope.variable, designClass[design])} data-design={design}>
      <body>{children}</body>
    </html>
  );
}
