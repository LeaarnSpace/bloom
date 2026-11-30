import { AppHeader, ButtonLink, HeaderLink, SiteFooter } from "@bloom/app-ui";
import type { ReactNode } from "react";
import { PUBLIC_SITE_URL } from "@/lib/site";

// Signed-out pages: Figma "Header / Signed out" (424:5) and the shared footer.
export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <AppHeader
        nav={[
          { href: `${PUBLIC_SITE_URL}/browse`, label: "ACTIVITIES" },
          { href: `${PUBLIC_SITE_URL}/discover`, label: "DISCOVER" },
          { href: `${PUBLIC_SITE_URL}/community`, label: "COMMUNITY" },
        ]}
        actions={
          <>
            <HeaderLink href="/" optional>
              For providers
            </HeaderLink>
            <HeaderLink href="/login">Log in</HeaderLink>
            <ButtonLink href="/signup" size="sm">
              Sign Up
            </ButtonLink>
          </>
        }
      />
      <main id="main">{children}</main>
      <SiteFooter siteUrl={PUBLIC_SITE_URL} />
    </>
  );
}
