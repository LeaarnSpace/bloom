import {
  AccountMenu,
  AccountMenuAction,
  AccountMenuItem,
  AppHeader,
  HeaderLink,
  Pill,
  SiteFooter,
} from "@bloom/app-ui";
import type { ReactNode } from "react";
import { signOut } from "@/app/actions/auth";
import { getCurrentProvider, requireUser } from "@/lib/session";
import { hasPro } from "@/lib/plan";
import { PUBLIC_SITE_URL, publicProfileUrl } from "@/lib/site";

// Signed-in pages: Figma "Header / Provider" (436:5) with the account menu
// (921:28 Free / 921:2 Pro). Each page still runs its own guard; layouts are
// not re-rendered on every navigation.
export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const provider = await getCurrentProvider();
  const name = provider?.name ?? user.email ?? user.phone ?? "Your account";
  const pro = hasPro(provider);

  return (
    <>
      <AppHeader
        homeHref="/dashboard"
        nav={
          provider
            ? [
                { href: "/dashboard", label: "DASHBOARD" },
                { href: "/enquiries", label: "ENQUIRIES" },
                { href: "/listings", label: "LISTINGS" },
              ]
            : []
        }
        actions={
          <>
            {provider?.publishedAt && (
              <HeaderLink href={publicProfileUrl(provider.slug)} external optional>
                View public profile
              </HeaderLink>
            )}
            <HeaderLink href={`${PUBLIC_SITE_URL}/help`} external optional>
              Help
            </HeaderLink>
            <AccountMenu name={name} detail={user.email ?? user.phone}>
              {provider && (
                <AccountMenuItem
                  href="/profile/preview"
                  title="Profile"
                  description="View and edit your provider details"
                />
              )}
              {provider && (
                <AccountMenuItem
                  href="/plans"
                  title="Plans"
                  extra={<Pill tone={pro ? "pro" : "info"}>{pro ? "Pro plan" : "Free plan"}</Pill>}
                  description={pro ? "You are on the Pro plan" : "You are on the Free plan"}
                  footer={pro ? undefined : "See what Pro adds  →"}
                />
              )}
              <AccountMenuItem
                href="/account"
                title="Account"
                description="Change your email or phone, or delete your account"
              />
              <AccountMenuAction>
                <form action={signOut}>
                  <button type="submit">Log out</button>
                </form>
              </AccountMenuAction>
            </AccountMenu>
          </>
        }
      />
      <main id="main">{children}</main>
      <SiteFooter siteUrl={PUBLIC_SITE_URL} />
    </>
  );
}
