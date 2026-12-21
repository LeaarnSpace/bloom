import {
  AccountMenu,
  AccountMenuAction,
  AccountMenuItem,
  Alert,
  AppHeader,
  Avatar,
  HeaderLink,
  SiteFooter,
} from "@bloom/app-ui";
import { canPublish, restrictedAccountMessage } from "@bloom/core";
import type { ReactNode } from "react";
import { signOut } from "@/app/actions/auth";
import { DesignSwitch } from "@/app/_shell/DesignSwitch";
import { MenuCard, ShellMenu, type MenuLink } from "@/app/_shell/ShellMenu";
import { getCurrentProvider, requireUser } from "@/lib/session";
import { PlanPill } from "@/app/_components/PlanPill";
import { getEntitlement } from "@/lib/plan";
import { CONTACT_EMAIL, PUBLIC_SITE_URL, publicProfileUrl } from "@/lib/site";

// Signed-in pages: Figma "Header / Provider" (436:5) with the account menu
// (921:28 Free / 921:2 Pro); below 1024 the phone menu (3324:536). Each page
// still runs its own guard; layouts are not re-rendered on every navigation.
export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const provider = await getCurrentProvider();
  const name = provider?.name ?? user.email ?? user.phone ?? "Your account";
  const entitlement = await getEntitlement(provider);
  const toggle = <DesignSwitch />;

  const nav = provider
    ? [
        { href: "/dashboard", label: "DASHBOARD" },
        { href: "/enquiries", label: "ENQUIRIES" },
        { href: "/listings", label: "LISTINGS" },
      ]
    : [];
  const links: MenuLink[] = [
    ...(provider?.publishedAt
      ? [{ href: publicProfileUrl(provider.slug), label: "View public profile", external: true }]
      : []),
    { href: `${PUBLIC_SITE_URL}/help`, label: "Help", external: true },
  ];

  return (
    <>
      <AppHeader
        homeHref="/dashboard"
        nav={nav}
        toggle={toggle}
        actions={
          <>
            {links.map((link) => (
              <HeaderLink key={link.href} href={link.href} external={link.external}>
                {link.label}
              </HeaderLink>
            ))}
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
        menu={
          <ShellMenu
            homeHref="/dashboard"
            toggle={toggle}
            nav={nav}
            links={provider ? [{ href: "/profile/preview", label: "Profile" }, ...links] : links}
            signOut={signOut}
          >
            {provider && (
              <MenuCard href="/plans" end={entitlement.plan === "free" ? "Upgrade" : undefined}>
                Plan <PlanPill entitlement={entitlement} />
              </MenuCard>
            )}
            <MenuCard href="/account">
              <Avatar name={name} size={44} />
              {name}
            </MenuCard>
          </ShellMenu>
        }
      />
      {!canPublish(user) && <Alert variant="bar" title={restrictedAccountMessage(CONTACT_EMAIL)} />}
      <main id="main">{children}</main>
      <SiteFooter siteUrl={PUBLIC_SITE_URL} />
    </>
  );
}
