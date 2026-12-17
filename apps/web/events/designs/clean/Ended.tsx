import Link from "next/link";
import { EndedNote } from "@/events/components/EndedNote";
import type { CardOccurrence } from "@/events/lib/card-event";
import { ENDED_COPY as COPY } from "@/events/lib/detail";
import { withBase } from "@/events/lib/paths";
import s from "./ended.module.css";
import { CleanPage } from "@/site/designs/clean/Shell";
import { BloomHero, ProviderCta } from "./Bloom";
import { SimilarSection } from "./Similar";
import t from "@/site/designs/clean/tokens.module.css";

// "Event ended or removed" (1901:33114; phones 1905:33409). Also the app's not-found page.
export function CleanEnded({ stillOn }: { stillOn: CardOccurrence[] }) {
  return (
    <CleanPage>
      <section className={s.section}>
        <div className={`${t.container} ${s.inner}`}>
          <Link href={withBase("/")} className={s.back}>
            ←&nbsp;&nbsp;Back to What&apos;s on
          </Link>
          <div className={s.titleBlock}>
            <p className={t.eyebrow}>{COPY.eyebrow}</p>
            <h1 className={s.title}>{COPY.title}</h1>
            <p className={s.lead}>{COPY.lead}</p>
          </div>
          <div className={s.actions}>
            <Link href={withBase("/")} className={t.button}>
              {COPY.thisWeek}
            </Link>
            <Link href={withBase("/?view=weekends")} className={t.buttonSecondary}>
              {COPY.thisWeekend}
            </Link>
          </div>
          <SimilarSection eyebrow={COPY.stillOnEyebrow} title={COPY.stillOnTitle} occurrences={stillOn} />
          <EndedNote className={s.note} linkClassName={s.contact} />
        </div>
      </section>
      {/* Phones go straight to the footer (1905:33409). */}
      <div className={s.wideOnly}>
        <BloomHero />
        <ProviderCta />
      </div>
    </CleanPage>
  );
}
