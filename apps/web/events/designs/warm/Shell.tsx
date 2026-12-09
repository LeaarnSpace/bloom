import Link from "next/link";
import { BloomLogo } from "@bloom/brand-icon/logo";
import type { ReactNode } from "react";
import { copyright } from "@bloom/designs/content";
import { BrandLockup, FooterColumns, FooterTagline } from "@bloom/designs/footer";
import { HeroIllustration } from "@bloom/designs/illustration";
import { DesignSwitch } from "@/events/components/DesignSwitch";
import { SITE_NAV } from "@bloom/design-kit";
import { siteUrl } from "@/events/lib/site";
import { SearchIcon } from "./icons";
import s from "./shell.module.css";
import t from "./tokens.module.css";
import { SearchForm } from "@/events/components/SearchForm";
import { withBase } from "@/events/lib/paths";

// The frame every warm What's on page sits in (Figma 1884:39347: "Nav",
// "Hero" at the bottom, "Footer").

export function WarmPage({ search, children }: { search?: string; children: ReactNode }) {
  return (
    <div className={t.page}>
      <Header search={search} />
      <main>{children}</main>
      <Footer />
    </div>
  );
}

// The site menu (design-kit SITE_NAV), as on the home page. We're on Events.
const NAV = SITE_NAV.map(({ id, label }) => ({
  label: label.toUpperCase(),
  href: id === "events" ? withBase("/") : id === "contact" ? siteUrl.contact() : undefined,
  current: id === "events",
}));

function Header({ search }: { search?: string }) {
  return (
    <header className={s.header}>
      <div className={`${t.container} ${s.headerInner}`}>
        <a href={siteUrl.home()} className={s.logo} aria-label="Bloom home">
          <BloomLogo />
        </a>
        <nav aria-label="Main" className={s.nav}>
          {NAV.map((item) =>
            item.href?.startsWith("/") ? (
              <Link key={item.label} href={item.href} aria-current={item.current ? "page" : undefined}>
                {item.label}
              </Link>
            ) : item.href ? (
              <a key={item.label} href={item.href}>
                {item.label}
              </a>
            ) : (
              <span key={item.label}>{item.label}</span>
            ),
          )}
        </nav>
        <div className={s.headerEnd}>
          <SearchForm className={s.search}>
            <SearchIcon />
            <label className={t.visuallyHidden} htmlFor="site-search">
              Search events
            </label>
            <input
              id="site-search"
              name="q"
              type="search"
              defaultValue={search}
              placeholder="Search events or experiences"
              autoComplete="off"
            />
          </SearchForm>
          <DesignSwitch active="warm" />
        </div>
      </div>
    </header>
  );
}

// "Find what helps your child bloom" above the footer.
export function BloomSection() {
  return (
    <section className={s.bloom} aria-labelledby="bloom-title">
      <div className={`${t.container} ${s.bloomInner}`}>
        <div className={s.bloomCopy}>
          <h2 id="bloom-title" className={s.bloomTitle}>
            Find what helps your child <strong>bloom</strong>
          </h2>
          <p className={s.bloomLead}>
            Swimming in Gbagada, coding in Lekki, piano in Ojodu. Discover activities close to home, see what matters
            before you decide, and hear from other parents who&apos;ve been there.
          </p>
        </div>
        <HeroIllustration className={s.bloomArt} />
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className={s.footer}>
      <div className={s.footerInner}>
        <div className={s.footerTop}>
          <div className={s.footerBrand}>
            <BrandLockup classes={{ name: s.lockupName, endorsement: s.lockupEndorsement }} />
            <FooterTagline className={s.tagline} />
          </div>
          <nav aria-label="Footer">
            <FooterColumns
              classes={{ root: s.footerNav, heading: s.footerHeading, links: s.footerLinks }}
              contactEmail={siteUrl.contactEmail()}
            />
          </nav>
        </div>
        <hr className={s.rule} />
        <p className={s.copyright}>{copyright()}</p>
      </div>
    </footer>
  );
}
