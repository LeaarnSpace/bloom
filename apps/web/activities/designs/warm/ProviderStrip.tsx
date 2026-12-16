import { siteUrl } from "@/events/lib/site";
import t from "@/events/designs/warm/tokens.module.css";
import s from "./activities.module.css";

/** The green "Run a children's programme?" strip (Figma 703:16144). */
export function ProviderStrip() {
  return (
    <section className={s.strip} aria-labelledby="run-a-programme">
      <div className={`${t.container} ${s.stripInner}`}>
        <div>
          <h2 id="run-a-programme" className={s.stripTitle}>
            Run a children’s programme?
          </h2>
          <p className={s.stripText}>Reach families looking for meaningful activities and experiences.</p>
        </div>
        <a href={siteUrl.providerApp()} className={`${t.button} ${s.outline} ${s.stripButton}`}>
          Become a provider&nbsp; →
        </a>
      </div>
    </section>
  );
}
