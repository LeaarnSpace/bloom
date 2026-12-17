import { Fragment, type ReactNode } from "react";
import { BloomLogo } from "@bloom/brand-icon/logo";
import { routes, SITE_NAV, siteNavHref } from "@bloom/design-kit";
import { HeroIllustration } from "../HeroIllustration";
import { MenuButton, MenuDrawer, type MenuClasses } from "../menu";
import { heroHeadline, heroLead, listProgrammeLabel } from "../content";
import { intro, Word } from "../motion";
import l from "../layout.module.css";
import s from "./masthead.module.css";

// The top of the page (header + hero), shared by every design so it stays in
// exactly the same place when visitors switch designs. Geometry follows design B
// (Figma 1847:38920). Colours come from the design: --ink, --muted, and
// --masthead-rule for the header's bottom border (none by default).
//
// Both play a short entrance on page load (shared/motion). Every design renders
// them as the first children of the page and of <main>, so React keeps them
// across a design switch and the entrance never replays.

// On phones the menu folds into a ☰ button that opens the shared menu drawer,
// as on What's on (Figma 1948:33420).
export function SiteHeader({
  actions,
  contactEmail,
  providerAppUrl,
  menu,
}: {
  actions?: ReactNode;
  contactEmail?: string;
  /** "List your programme" in the phone menu. */
  providerAppUrl?: string;
  /** The design's own look for the phone menu. */
  menu?: MenuClasses;
}) {
  const logo = (
    <a href={routes.home()} aria-label="Bloom home" className={s.logo}>
      <BloomLogo />
    </a>
  );
  return (
    <header className={s.header}>
      <div className={`${l.container} ${s.headerInner}`}>
        <a href={routes.home()} aria-label="Bloom home" {...intro("drop", s.logo, 40)}>
          <BloomLogo />
        </a>
        <nav aria-label="Main" {...intro("drop", s.nav, 80)}>
          {SITE_NAV.map(({ id, label }) => {
            const href = siteNavHref(id, contactEmail);
            // Plain <a>: a full page load, so each page gets its own design and fonts.
            return href ? (
              <a key={id} href={href} className={s.navLink}>
                {label}
              </a>
            ) : (
              <span key={id} className={s.navLink}>
                {label}
              </span>
            );
          })}
        </nav>
        <div {...intro("drop", s.actions, 120)}>
          {actions}
          <MenuButton className={menu?.open ? `${s.menuButton} ${menu.open}` : s.menuButton} />
        </div>
      </div>
      <MenuDrawer
        logo={logo}
        contactEmail={contactEmail}
        action={providerAppUrl ? { label: listProgrammeLabel, href: providerAppUrl } : undefined}
        classes={{ root: s.menu, button: s.menuAction, ...menu }}
      />
    </header>
  );
}

// Word by word for the entrance; wide screens break the line after "helps".
const headlineWords = heroHeadline.lead.split(" ");

export function Hero() {
  return (
    <section>
      <div className={`${l.container} ${s.heroInner}`}>
        <div className={s.heroCopy}>
          <h1 {...intro("words", s.headline, 100)}>
            {headlineWords.map((word, i) => (
              <Fragment key={i}>
                <Word index={i}>{word}</Word> {i === 2 && <br className={s.headlineBreak} />}
              </Fragment>
            ))}
            <strong>
              <Word index={headlineWords.length}>{heroHeadline.emphasis}</Word>
            </strong>
          </h1>
          <p {...intro("rise", s.lead, 450)}>{heroLead}</p>
        </div>
        <HeroIllustration {...intro("settle", s.illustration)} />
      </div>
    </section>
  );
}
