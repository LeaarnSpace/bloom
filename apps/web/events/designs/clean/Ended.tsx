import Link from "next/link";
import type { EventOccurrence } from "@bloom/core";
import { siteUrl } from "@/events/lib/site";
import s from "./ended.module.css";
import { BloomHero, CleanPage, ProviderCta } from "./Shell";
import { SimilarSection } from "./SimilarCard";
import t from "./tokens.module.css";
import { withBase } from "@/events/lib/paths";

// "Event ended or removed" (1901:33114). Also the app's not-found page.
export function CleanEnded({ stillOn }: { stillOn: EventOccurrence[] }) {
  const contact = siteUrl.contact();
  return (
    <CleanPage>
      <section className={s.section}>
        <div className={`${t.container} ${s.inner}`}>
          <Link href={withBase("/")} className={s.back}>
            ←&nbsp;&nbsp;Back to What&apos;s on
          </Link>
          <div className={s.titleBlock}>
            <p className={t.eyebrow}>EVENT UNAVAILABLE</p>
            <h1 className={s.title}>This event has ended or been removed</h1>
            <p className={s.lead}>
              The date may have passed, or the organiser may have asked us to take it down. Here is what is on this
              week.
            </p>
          </div>
          <div className={s.actions}>
            <Link href={withBase("/")} className={t.button}>
              See this week&apos;s events
            </Link>
            <Link href={withBase("/?view=weekends")} className={t.buttonSecondary}>
              See this weekend
            </Link>
          </div>
          <SimilarSection eyebrow="HAPPENING THIS WEEK" title="Still on this week" occurrences={stillOn} />
          <p className={s.note}>
            Think this is a mistake?{" "}
            {contact ? (
              <a href={contact} className={s.contact}>
                Contact us
              </a>
            ) : (
              "Contact us"
            )}{" "}
            and we will check.
          </p>
        </div>
      </section>
      <BloomHero />
      <ProviderCta />
    </CleanPage>
  );
}
