import Image from "next/image";
import Link from "next/link";
import type { EventOccurrence } from "@bloom/core";
import { siteUrl } from "@/events/lib/site";
import { SimilarSection } from "./Detail";
import { ArrowLeftIcon } from "./icons";
import { BloomSection, WarmPage } from "./Shell";
import noResults from "./images/no-results.png";
import s from "./detail.module.css";
import t from "./tokens.module.css";
import { withBase } from "@/events/lib/paths";

// Unknown, removed and finished events in the warm design. Figma draws this
// page only for the clean design, so it uses the warm "No Events found" parts.
export function WarmEnded({ stillOn }: { stillOn: EventOccurrence[] }) {
  const contact = siteUrl.contact();
  return (
    <WarmPage>
      <div className={`${t.container} ${s.page}`}>
        <Link href={withBase("/")} className={s.back}>
          <ArrowLeftIcon />
          Back to What&apos;s on
        </Link>
        <div className={s.ended}>
          <Image src={noResults} alt="" sizes="16rem" className={s.endedArt} preload />
          <h1 className={s.endedTitle}>This event has ended or been removed</h1>
          <p className={s.endedText}>
            The date may have passed, or the organiser may have asked us to take it down. Here is what is on this week.
            Think this is a mistake? {contact ? <a href={contact}>Contact us</a> : "Contact us"} and we will check.
          </p>
          <Link href={withBase("/")} className={t.button}>
            See this week&apos;s events
          </Link>
        </div>
        <SimilarSection eyebrow="HAPPENING THIS WEEK" title="Still on this week" occurrences={stillOn} />
      </div>
      <BloomSection />
    </WarmPage>
  );
}
