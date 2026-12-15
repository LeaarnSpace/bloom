import { iconLinks } from "@bloom/brand-icon";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { UrlSearchSync } from "@/events/components/url-search";
import { isEventsDesign } from "@/events/lib/design";
import { siteUrl } from "@/events/lib/site";
import { manrope } from "../fonts";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl.origin()),
  icons: iconLinks(),
  title: { default: "What’s on for kids · Bloom", template: "%s · Bloom" },
  description: "Weekly sessions, open days and family events for children aged 5 to 15 across Lagos and Abuja.",
};

// One static copy of What's on per design; proxy.ts sends each visitor to
// theirs, so nothing here reads cookies and pages can be served from the cache.
// Each copy is built on its first visit (building the app never needs the database).
export const generateStaticParams = () => [];

export default async function EventsLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ design: string }>;
}) {
  const { design } = await params;
  if (!isEventsDesign(design)) notFound();
  return (
    <html lang="en-NG" data-design={design} className={manrope.variable}>
      <body style={{ margin: 0 }}>
        {children}
        <UrlSearchSync />
      </body>
    </html>
  );
}
