import Link from "next/link";
import { EndedNote } from "@/events/components/EndedNote";
import type { CardOccurrence } from "@/events/lib/card-event";
import { ENDED_COPY as COPY } from "@/events/lib/detail";
import { withBase } from "@/events/lib/paths";
import { SimilarSection } from "./Detail";
import { ArrowLeftIcon } from "@/site/designs/warm/icons";
import { WarmPage } from "@/site/designs/warm/Shell";
import { BloomSection } from "./Bloom";
import s from "./detail.module.css";
import t from "@/site/designs/warm/tokens.module.css";

// Unknown, removed and finished events in the warm design. Figma draws this
// page only for clean (1901:33114, phones 1905:33409), so it has clean's words
// and, on phones, clean's layout, in warm's look; wider screens add the warm
// "No Events found" picture.
export function WarmEnded({ stillOn }: { stillOn: CardOccurrence[] }) {
  return (
    <WarmPage>
      <div className={`${t.container} ${s.page}`}>
        <Link href={withBase("/")} className={s.back}>
          <ArrowLeftIcon />
          Back to What&apos;s on
        </Link>
        <div className={s.ended}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={withBase("/no-results.webp")}
            alt=""
            width={256}
            height={256}
            className={s.endedArt}
            fetchPriority="high"
          />
          <p className={s.eyebrow}>{COPY.eyebrow}</p>
          <h1 className={s.endedTitle}>{COPY.title}</h1>
          <p className={s.endedText}>{COPY.lead}</p>
          <div className={s.endedActions}>
            <Link href={withBase("/")} className={t.button}>
              {COPY.thisWeek}
            </Link>
            <Link href={withBase("/?view=weekends")} className={`${t.button} ${s.buttonSecondary}`}>
              {COPY.thisWeekend}
            </Link>
          </div>
        </div>
        <SimilarSection eyebrow={COPY.stillOnEyebrow} title={COPY.stillOnTitle} occurrences={stillOn} />
        <EndedNote className={s.endedNote} linkClassName={s.endedLink} />
      </div>
      {/* Phones go straight to the footer, as clean's do (1905:33409). */}
      <div className={s.wideOnly}>
        <BloomSection />
      </div>
    </WarmPage>
  );
}
