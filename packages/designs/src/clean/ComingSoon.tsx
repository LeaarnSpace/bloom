import type { ComingSoonProps } from "@bloom/design-kit";
import { BrandLockup, FooterColumns, FooterTagline } from "../shared/Footer";
import { SignupForm } from "../shared/SignupForm";
import { DesignToggle } from "../shared/design-toggle";
import { Hero, SiteHeader } from "../shared/masthead";
import { reveal, Words } from "../shared/motion";
import { TapHover } from "../shared/tap-hover";
import { categoryHref, copyright, homeCopy, interestCategories, specialNeedsCategories } from "../shared/content";
import { interestArt, specialNeedsArt } from "./art";
import { CategoryCard } from "./CategoryCard";
import f from "../shared/footer.module.css";
import l from "../shared/layout.module.css";
import s from "./styles.module.css";

// Design B — "Clean". Figma node 2576:53971 (Bloom Homepage - Temp (Coming soon)).
// Built as drawn: a category card links to its activities once it has some; footer
// links are plain text until their pages exist.
// Sections reveal on scroll (shared/motion): titles word by word, the rest rises in.

// Each card's hover background, in order (Figma: "Hover V1" to "Hover V8",
// Playground page). The interest cards use all eight; the special needs cards
// repeat the first four (user request, 2026-11-19).
const cardHoverColors = ["#fef5e3", "#e3edf7", "#e7bfe2", "#c4f2c8", "#e4f7ee", "#fcf0dc", "#d2c5be", "#fcf8d4"];
const hoverColor = (index: number) => cardHoverColors[index % cardHoverColors.length];

export function ComingSoon({ signup, designSwitcher, contactEmail, providerAppUrl, openCategories }: ComingSoonProps) {
  return (
    <div className={s.page}>
      <SiteHeader
        contactEmail={contactEmail}
        providerAppUrl={providerAppUrl}
        actions={designSwitcher && <DesignToggle switcher={designSwitcher} side="end" />}
      />

      <main>
        <Hero />

        <section className={s.categories}>
          <div className={l.container}>
            <h2 {...reveal("words", s.sectionTitle)}>
              <Words text={homeCopy.interestTitle} />
            </h2>
            <div className={s.grid}>
              {interestCategories.map((c, i) => (
                <CategoryCard
                  key={c.key}
                  category={c}
                  href={categoryHref(c.key, openCategories)}
                  art={interestArt[c.key as keyof typeof interestArt]}
                  hoverColor={hoverColor(i)}
                />
              ))}
            </div>

            <div className={s.specialNeeds}>
              <div className={s.specialNeedsHead}>
                <h2 {...reveal("words", s.specialNeedsTitle)}>
                  <Words text={homeCopy.inclusiveTitle} />
                </h2>
                <p {...reveal("rise", s.specialNeedsText, 100)}>{homeCopy.inclusiveIntro}</p>
              </div>
              <div className={`${s.grid} ${s.specialNeedsGrid}`}>
                {specialNeedsCategories.map((c, i) => (
                  <CategoryCard
                    key={c.key}
                    category={c}
                    href={categoryHref(c.key, openCategories)}
                    art={specialNeedsArt[c.key as keyof typeof specialNeedsArt]}
                    hoverColor={hoverColor(i)}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className={s.signup} id="signup">
          <div {...reveal("rise", `${l.container} ${s.signupInner}`)}>
            <p className={s.signupCopy}>{homeCopy.loopIntro}</p>
            <SignupForm
              signup={signup}
              placeholder={homeCopy.loopPlaceholder}
              buttonLabel={homeCopy.loopButton}
              classes={{ form: s.form, input: s.input, button: s.button, confirmation: s.confirmation }}
            />
          </div>
        </section>
      </main>

      <footer className={s.footer}>
        <div className={s.footerRule} />
        <div {...reveal("rise", `${l.container} ${s.footerContent}`)}>
          <div className={s.footerBrand}>
            <BrandLockup classes={{ name: f.lockupName, endorsement: f.lockupEndorsement }} />
            <FooterTagline className={s.footerTagline} />
          </div>
          <FooterColumns
            classes={{ root: s.footerNav, column: f.column, heading: f.heading, links: f.links }}
            contactEmail={contactEmail}
            providerAppUrl={providerAppUrl}
          />
        </div>
        <div className={`${l.container} ${s.footerDivider}`} />
        <p {...reveal("rise", `${l.container} ${s.copyright}`)}>{copyright()}</p>
      </footer>
      <TapHover />
    </div>
  );
}
