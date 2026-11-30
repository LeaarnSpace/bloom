import { iconLinks } from "@bloom/brand-icon";
import { BASE_PATH } from "@/lib/paths";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { activeDesign } from "@/lib/design";
import { manrope } from "./fonts";

export const metadata: Metadata = {
  icons: iconLinks(BASE_PATH),
  title: { default: "What’s on for kids · Bloom", template: "%s · Bloom" },
  description: "Weekly sessions, open days and family events for children aged 5 to 15 across Lagos and Abuja.",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const design = await activeDesign();
  return (
    <html lang="en-NG" data-design={design} className={manrope.variable}>
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
