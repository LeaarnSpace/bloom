import {
  AccountMenu,
  AccountMenuAction,
  AccountMenuItem,
  Alert,
  AppHeader,
  HeaderLink,
  SiteFooter,
} from "@bloom/app-ui";
import { canPublish, restrictedAccountMessage } from "@bloom/core";
import type { ReactNode } from "react";
import { signOut } from "@/app/actions/auth";
import { getCurrentProvider, requireUser } from "@/lib/session";
import { PlanPill } from "@/app/_components/PlanPill";
import { getEntitlement } from "@/lib/plan";
import { CONTACT_EMAIL, PUBLIC_SITE_URL, publicProfileUrl } from "@/lib/site";

// Signed-in pages: Figma "Header / Provider" (436:5) with the account menu
// (921:28 Free / 921:2 Pro). Each page still runs its own guard; layouts are
// not re-rendered on every navigation.
export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const provider = await getCurrentProvider();
  const name = provider?.name ?? user.email ?? user.phone ?? "Your account";
  const entitlement = await getEntitlement(provider);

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
                  extra={<PlanPill entitlement={entitlement} />}
                  description={`You are on the ${entitlement.planName} plan`}
                  footer={entitlement.plan === "free" ? "See what Pro adds  →" : undefined}
                />
              )}
              <AccountMenuItem
                href="/account"
                title="Account"
                description="Change your email, or delete your account"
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
      {!canPublish(user) && <Alert variant="bar" title={restrictedAccountMessage(CONTACT_EMAIL)} />}
      <main id="main">{children}</main>
      <SiteFooter siteUrl={PUBLIC_SITE_URL} />
    </>
  );
}
