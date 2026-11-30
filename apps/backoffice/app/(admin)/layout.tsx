import Link from "next/link";
import type { ReactNode } from "react";
import { adminLabel, getCurrentAdmin } from "@/lib/auth";
import { AppShell, NavIcon, type NavItem } from "@/ui";
import { signOut } from "./actions";
import s from "./admin.module.css";

const NAV: NavItem[] = [
  { href: "/", label: "Overview", icon: "home" },
  { href: "/providers", label: "Providers", icon: "providers" },
  { href: "/listings", label: "Listings", icon: "listings" },
  { href: "/events", label: "Events", icon: "events" },
  { href: "/ads", label: "Ads", icon: "ads" },
];

const initials = (label: string) =>
  label
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

// Display only. Each page and action checks access itself (requireAdmin),
// because a layout doesn't re-run on every navigation.
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const admin = await getCurrentAdmin();
  const label = admin && adminLabel(admin);
  return (
    <AppShell
      product="Back office"
      nav={admin ? NAV : undefined}
      account={
        label && (
          <>
            <Link href="/account" className={s.account}>
              <span className={s.avatar} aria-hidden>
                {initials(label)}
              </span>
              <span className={s.accountText}>
                <span className={s.accountName}>{label}</span>
                <span className={s.accountRole}>Admin</span>
              </span>
            </Link>
            <form action={signOut}>
              <button type="submit" className={s.signOut}>
                <NavIcon name="signOut" size={18} />
                <span className={s.signOutLabel}>Sign out</span>
              </button>
            </form>
          </>
        )
      }
    >
      {children}
    </AppShell>
  );
}
