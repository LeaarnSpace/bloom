import Link from "next/link";
import { BloomLogo } from "@bloom/brand-icon/logo";
import type { ReactNode } from "react";
import { copyright } from "@bloom/designs/content";
import { HeroIllustration } from "@bloom/designs/illustration";
import { DesignSwitch } from "@/events/components/DesignSwitch";
import { SearchIcon } from "@/events/components/icons";
import { SITE_NAV } from "@bloom/design-kit";
import { siteUrl } from "@/events/lib/site";
import { RoundupForm } from "./RoundupForm";
import s from "./shell.module.css";
import t from "./tokens.module.css";
import { SearchForm } from "@/events/components/SearchForm";
import { withBase } from "@/events/lib/paths";

// The frame every clean What's on page sits in.

export function CleanPage({ search, children }: { search?: string; children: ReactNode }) {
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
          <DesignSwitch active="clean" />
        </div>
      </div>
    </header>
  );
}

export function BloomHero() {
  return (
    <section className={s.bloomHero} aria-labelledby="bloom-hero">
      <div className={`${t.container} ${s.bloomHeroInner}`}>
        <div className={s.bloomHeroCopy}>
          <h2 id="bloom-hero" className={s.bloomHeadline}>
            Find what helps
            <br />
            your child <strong>bloom</strong>
          </h2>
          <p className={s.bloomLead}>
            Swimming in Gbagada, coding in Lekki, piano in Ojodu. Discover activities close to home, see what matters
            before you decide, and hear from other parents who&apos;ve been there.
          </p>
          <RoundupForm variant="loop" />
        </div>
        <HeroIllustration className={s.bloomArt} />
      </div>
    </section>
  );
}

export function ProviderCta() {
  return (
    <section className={s.cta}>
      <div className={`${t.container} ${s.ctaInner}`}>
        <div className={s.ctaCopy}>
          <h2 className={s.ctaTitle}>Help families discover what you offer.</h2>
          <p className={s.ctaLead}>
            List your event with clear details so parents can understand what is on and decide if it’s right for their
            child.
          </p>
        </div>
        {siteUrl.listEvent() && (
          <a href={siteUrl.listEvent()} className={s.ctaButton}>
            List your event
          </a>
        )}
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className={s.footer}>
      <div className={t.container}>
        <div className={s.footerTop}>
          <div className={s.footerBrand}>
            {/* Figma "Lockup / Bloom by Learnspace": the name, no icon. */}
            <div className={s.lockup}>
              <p className={s.lockupName}>Bloom</p>
              <p className={s.lockupEndorsement}>BY LEARNSPACE</p>
            </div>
            <p className={s.tagline}>
              Helping parents in Nigeria find
              <br />
              the right opportunities for their children.
            </p>
          </div>
          <nav aria-label="Footer" className={s.footerNav}>
            <div className={s.footerColumn}>
              <p className={s.footerHeading}>TRUST</p>
              <ul className={s.footerLinks}>
                <li>Privacy</li>
                <li>Safeguarding</li>
              </ul>
            </div>
            <div className={s.footerColumn}>
              <p className={s.footerHeading}>FOR ORGANISERS</p>
              <ul className={s.footerLinks}>
                <li>{siteUrl.listEvent() ? <a href={siteUrl.listEvent()}>List your event</a> : "List your event"}</li>
                <li>How it works</li>
              </ul>
            </div>
          </nav>
        </div>
        <p className={s.copyright}>{copyright()}</p>
      </div>
    </footer>
  );
}
