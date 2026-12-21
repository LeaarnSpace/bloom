import { AppHeader, ButtonLink, HeaderLink, SiteFooter } from "@bloom/app-ui";
import type { ReactNode } from "react";
import { DesignSwitch } from "@/app/_shell/DesignSwitch";
import { ShellMenu } from "@/app/_shell/ShellMenu";
import { PUBLIC_SITE_URL } from "@/lib/site";

const NAV = [
  { href: `${PUBLIC_SITE_URL}/browse`, label: "ACTIVITIES" },
  { href: `${PUBLIC_SITE_URL}/discover`, label: "DISCOVER" },
  { href: `${PUBLIC_SITE_URL}/community`, label: "COMMUNITY" },
];

// Signed-out pages: Figma "Header / Signed out" (424:5) and the shared footer.
export default function PublicLayout({ children }: { children: ReactNode }) {
  const toggle = <DesignSwitch />;
  return (
    <>
      <AppHeader
        nav={NAV}
        toggle={toggle}
        actions={
          <>
            <HeaderLink href="/">For providers</HeaderLink>
            <HeaderLink href="/login" boxed>
              Log in
            </HeaderLink>
            <ButtonLink href="/signup" size="sm">
              Sign Up
            </ButtonLink>
          </>
        }
        menu={
          <ShellMenu
            homeHref="/"
            toggle={toggle}
            nav={NAV}
            links={[
              { href: "/", label: "For providers" },
              { href: "/login", label: "Log in" },
            ]}
          >
            <ButtonLink href="/signup" block>
              Sign Up
            </ButtonLink>
          </ShellMenu>
        }
      />
      <main id="main">{children}</main>
      <SiteFooter siteUrl={PUBLIC_SITE_URL} />
    </>
  );
}
