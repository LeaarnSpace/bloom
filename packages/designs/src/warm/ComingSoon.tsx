import type { ComingSoonProps } from "@bloom/design-kit";
import { BrandLockup, FooterColumns, FooterTagline } from "../shared/Footer";
import { SignupForm } from "../shared/SignupForm";
import { DesignToggle } from "../shared/design-toggle";
import { Hero, SiteHeader } from "../shared/masthead";
import { reveal, Words } from "../shared/motion";
import { TapHover } from "../shared/tap-hover";
import { categoryHref, copyright, homeCopy, interestCategories, specialNeedsCategories } from "../shared/content";
import atom from "./icons/atom.png";
import book from "./icons/book.png";
import brain from "./icons/brain.png";
import dumbbell from "./icons/dumbbell.png";
import eye from "./icons/eye.png";
import faces from "./icons/faces.png";
import globe from "./icons/globe.png";
import lotus from "./icons/lotus.png";
import toolbox from "./icons/toolbox.png";
import wheelchair from "./icons/wheelchair.png";
import { CategoryCard, type CardIcon } from "./CategoryCard";
import { warmMenu } from "./menu";
import f from "../shared/footer.module.css";
import l from "../shared/layout.module.css";
import s from "./styles.module.css";

// Design A — "Warm". Figma node 1847:39911 (Parent · Homepage — Special needs, Desktop 1440).
// Header and hero are shared (shared/masthead) so they sit exactly where design B has them.
// Warm's look, clean's words (shared/content): clean leads the text, so warm's
// own Figma labels and notes aren't shown. Figma's quirk kept:
// "Creative & Expressive Arts" reuses the dumbbell icon.
// A category card links to its activities once it has some; footer links are
// plain text until their pages exist.
// Sections reveal on scroll (shared/motion): titles word by word, the rest rises in.

const interestIcons: Record<string, CardIcon> = {
  physical: dumbbell,
  creative: dumbbell,
  cognitive: book,
  stem: atom,
  "life-skills": toolbox,
  "social-emotional": faces,
  spiritual: lotus,
  "socio-cultural": globe,
};

const specialNeedsIcons: Record<string, CardIcon> = {
  "physical-medical": wheelchair,
  sensory: eye,
  learning: brain,
  neurodevelopmental: faces,
};

export function ComingSoon({ signup, designSwitcher, contactEmail, providerAppUrl, openCategories }: ComingSoonProps) {
  return (
    <div className={s.page}>
      <SiteHeader
        contactEmail={contactEmail}
        providerAppUrl={providerAppUrl}
        menu={warmMenu}
        actions={designSwitcher && <DesignToggle switcher={designSwitcher} side="start" />}
      />
      <main>
        {/* Hero first inside <main>, as in design B, so React keeps it across a switch. */}
        <Hero />

        <div className={`${l.container} ${s.main}`}>
          <section className={s.interests}>
            <div className={s.sectionHead}>
              <h2 {...reveal("words", s.sectionTitle)}>
                <Words text={homeCopy.interestTitle} />
              </h2>
            </div>
            <div className={s.grid}>
              {interestCategories.map((c) => (
                <CategoryCard
                  key={c.key}
                  category={c}
                  icon={interestIcons[c.key]!}
                  href={categoryHref(c.key, openCategories)}
                />
              ))}
            </div>
          </section>

          <section className={s.panel}>
            <div className={s.sectionHead}>
              <h2 {...reveal("words", s.panelTitle)}>
                <Words text={homeCopy.inclusiveTitle} />
              </h2>
              <p {...reveal("rise", `${s.sectionIntro} ${s.ink}`, 100)}>{homeCopy.inclusiveIntro}</p>
            </div>
            <div className={`${s.grid} ${s.needs}`}>
              {specialNeedsCategories.map((c) => (
                <CategoryCard
                  key={c.key}
                  category={c}
                  href={categoryHref(c.key, openCategories)}
                  icon={specialNeedsIcons[c.key]!}
                  tall
                />
              ))}
            </div>
          </section>

          <section {...reveal("rise", s.signup)} id="signup">
            <div className={s.signupText}>
              <p className={s.signupIntro}>{homeCopy.loopIntro}</p>
            </div>
            <SignupForm
              signup={signup}
              placeholder={homeCopy.loopPlaceholder}
              buttonLabel={homeCopy.loopButton}
              classes={{ form: s.form, input: s.input, button: s.button, confirmation: s.confirmation }}
            />
          </section>
        </div>
      </main>

      <footer className={s.footer}>
        <div {...reveal("rise", s.footerTop)}>
          <div className={s.footerBrand}>
            <BrandLockup classes={{ name: f.lockupName, endorsement: f.lockupEndorsement }} />
            <FooterTagline className={s.footerTagline} />
          </div>
          <FooterColumns
            classes={{ root: f.columns, column: s.footerColumn, heading: f.heading, links: f.links }}
            contactEmail={contactEmail}
            providerAppUrl={providerAppUrl}
          />
        </div>
        <div className={s.footerRule} />
        <p {...reveal("rise", s.copyright)}>{copyright()}</p>
      </footer>
      <TapHover />
    </div>
  );
}
