import { heroHeadline } from "@bloom/designs/content";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { motionBootScript, ScrollReveal } from "@bloom/designs";
import { getActiveDesign } from "@bloom/designs/server";
import { Tracker } from "@bloom/tracking/client";
import { iconLinks } from "@bloom/brand-icon";
import { siteMode } from "@/lib/site-mode";
import { setDesign } from "@/lib/design-actions";
import { manrope } from "@bloom/next-app/fonts";
import "../page.css";

export const metadata: Metadata = {
  title: `Bloom — ${heroHeadline.lead} ${heroHeadline.emphasis}`,
  description:
    "Explore how children grow and learn. Find programmes, providers and available dates for your family in Nigeria.",
  icons: iconLinks(),
};

// Sideways iPhones: the page's colour reaches both edges (see app/page.css).
export const viewport: Viewport = { viewportFit: "cover" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { id, selected, options, ui } = await getActiveDesign();
  // Before launch the design's ComingSoon page owns the whole screen.
  const body =
    siteMode() === "coming-soon" ? (
      children
    ) : (
      <>
        <ui.Shell
          designSwitcher={<ui.DesignSwitcher options={options} selected={selected} activeId={id} action={setDesign} />}
        >
          {children}
        </ui.Shell>
        <Tracker />
      </>
    );
  return (
    // suppressHydrationWarning: the motion boot script adds data-motion to <html> before React loads.
    <html lang="en-NG" data-design={id} className={manrope.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: motionBootScript }} />
      </head>
      <body style={{ margin: 0 }}>
        {body}
        <ScrollReveal />
      </body>
    </html>
  );
}
