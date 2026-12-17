import { heroHeadline, homeCopy } from "@bloom/designs/content";
import { HeroIllustration } from "@bloom/designs/illustration";
import s from "@/site/designs/clean/shell.module.css";
import t from "@/site/designs/clean/tokens.module.css";
import { siteUrl } from "@/site/lib/site";
import { RoundupForm } from "./RoundupForm";

// What's on's sections above the footer (their look is the shell's).

// "Find what helps / your child bloom": the break falls after "helps".
const headlineWords = heroHeadline.lead.split(" ");

export function BloomHero() {
  return (
    <section className={s.bloomHero} aria-labelledby="bloom-hero">
      <div className={`${t.container} ${s.bloomHeroInner}`}>
        <div className={s.bloomHeroCopy}>
          <h2 id="bloom-hero" className={s.bloomHeadline}>
            {headlineWords.slice(0, 3).join(" ")}
            <br />
            {headlineWords.slice(3).join(" ")} <strong>{heroHeadline.emphasis}</strong>
          </h2>
          <p className={s.bloomLead}>{homeCopy.loopIntro}</p>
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
