import { iconLinks } from "@bloom/brand-icon";
import "@bloom/app-ui/tokens.css";
import "./globals.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { manrope } from "@bloom/next-app/fonts";

export const metadata: Metadata = {
  icons: iconLinks(),
  title: "Bloom back office",
  // Internal tool: keep it out of search engines.
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-NG" className={manrope.variable}>
      <body>{children}</body>
    </html>
  );
}
