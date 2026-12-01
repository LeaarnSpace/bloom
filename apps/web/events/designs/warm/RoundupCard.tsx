"use client";

import { ROUNDUP_CHANNEL_IDS, ROUNDUP_CHANNELS, useRoundup } from "@/events/components/useRoundup";
import s from "./landing.module.css";
import t from "./tokens.module.css";

// "Subscribe card" in the hero (Figma 1884:39347).
export function RoundupCard() {
  const { state, action, pending, channel, setChannel, field } = useRoundup();
  const errorId = "warm-roundup-error";
  return (
    <section className={s.subscribe} aria-labelledby="warm-roundup-title">
      <p className={s.subscribeEyebrow}>WEEKLY ROUND-UP</p>
      <div className={s.subscribeIntro}>
        <h2 id="warm-roundup-title" className={s.subscribeTitle}>
          Get a little inspiration every Friday
        </h2>
        <p className={s.subscribeLead}>
          A short list of events matched to your child’s age band and your preferred area.
        </p>
      </div>
      <form action={action} className={s.subscribeForm} noValidate>
        <div className={s.channels} role="group" aria-label="Send it by">
          {ROUNDUP_CHANNEL_IDS.map((id) => (
            <button
              key={id}
              type="button"
              className={t.chip}
              aria-pressed={channel === id}
              onClick={() => setChannel(id)}
            >
              {ROUNDUP_CHANNELS[id].label}
            </button>
          ))}
        </div>
        <input type="hidden" name="channel" value={channel} />
        <div className={s.field}>
          <label className={s.fieldLabel} htmlFor="warm-roundup-contact">
            {field.field}
          </label>
          <input
            key={channel}
            id="warm-roundup-contact"
            name="contact"
            type={field.type}
            required
            autoComplete={field.autoComplete}
            placeholder={field.placeholder}
            className={s.fieldInput}
            aria-invalid={!!state.error}
            aria-describedby={state.error ? errorId : undefined}
          />
          {state.error && (
            <p id={errorId} role="alert" className={s.fieldError}>
              {state.error}
            </p>
          )}
        </div>
        <button type="submit" className={`${t.button} ${s.subscribeButton}`} disabled={pending}>
          Subscribe
        </button>
      </form>
    </section>
  );
}
