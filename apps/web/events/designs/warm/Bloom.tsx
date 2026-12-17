import { heroHeadline, homeCopy } from "@bloom/designs/content";
import { HeroIllustration } from "@bloom/designs/illustration";
import s from "@/site/designs/warm/shell.module.css";
import t from "@/site/designs/warm/tokens.module.css";

// "Find what helps your child bloom" above the footer.
export function BloomSection() {
  return (
    <section className={s.bloom} aria-labelledby="bloom-title">
      <div className={`${t.container} ${s.bloomInner}`}>
        <div className={s.bloomCopy}>
          <h2 id="bloom-title" className={s.bloomTitle}>
            {heroHeadline.lead} <strong>{heroHeadline.emphasis}</strong>
          </h2>
          <p className={s.bloomLead}>{homeCopy.loopIntro}</p>
        </div>
        <HeroIllustration className={s.bloomArt} />
      </div>
    </section>
  );
}
