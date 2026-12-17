import { PROVIDER_STRIP_COPY as COPY } from "@/activities/lib/copy";
import { siteUrl } from "@/site/lib/site";
import t from "@/site/designs/warm/tokens.module.css";
import s from "./activities.module.css";

/** The green "Run a children's programme?" strip (Figma 703:16144). */
export function ProviderStrip() {
  return (
    <section className={s.strip} aria-labelledby="run-a-programme">
      <div className={`${t.container} ${s.stripInner}`}>
        <div>
          <h2 id="run-a-programme" className={s.stripTitle}>
            {COPY.title}
          </h2>
          <p className={s.stripText}>{COPY.lead}</p>
        </div>
        <a href={siteUrl.providerApp()} className={`${t.button} ${s.outline} ${s.stripButton}`}>
          {COPY.button}&nbsp; →
        </a>
      </div>
    </section>
  );
}
