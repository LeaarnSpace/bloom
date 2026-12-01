"use client";

import { ROUNDUP_CHANNEL_IDS, ROUNDUP_CHANNELS, useRoundup } from "@/events/components/useRoundup";
import s from "./roundup.module.css";
import shell from "./shell.module.css";
import t from "./tokens.module.css";

// "card": the Weekly round-up card beside the page title (1638:30313).
// "loop": the one-line email form under "Find what helps your child bloom".
export function RoundupForm({ variant }: { variant: "card" | "loop" }) {
  const { state, action, pending, channel, setChannel, field: c } = useRoundup();
  const errorId = `roundup-error-${variant}`;

  if (variant === "loop") {
    return (
      <form action={action} className={shell.loopForm} noValidate>
        <input type="hidden" name="channel" value="email" />
        <label className={t.visuallyHidden} htmlFor="loop-email">
          Email address
        </label>
        <input
          id="loop-email"
          name="contact"
          type="email"
          required
          autoComplete="email"
          placeholder="Enter your Email"
          className={shell.loopField}
          aria-invalid={!!state.error}
          aria-describedby={state.error ? errorId : undefined}
        />
        <button type="submit" className={`${t.button} ${shell.loopButton}`} disabled={pending}>
          Stay in the loop
        </button>
        {state.error && (
          <p id={errorId} role="alert" className={shell.formNote}>
            {state.error}
          </p>
        )}
      </form>
    );
  }

  return (
    <section className={s.card} aria-labelledby="roundup-title">
      <p className={t.eyebrow}>WEEKLY ROUND-UP</p>
      <h2 id="roundup-title" className={s.title}>
        Get the week’s events on Friday
      </h2>
      <p className={s.lead}>A short list by email or WhatsApp, matched to your child’s age band and area.</p>
      <form action={action} noValidate>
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
        <label className={s.label} htmlFor="roundup-contact">
          {c.field}
        </label>
        <input
          key={channel}
          id="roundup-contact"
          name="contact"
          type={c.type}
          required
          autoComplete={c.autoComplete}
          placeholder={c.placeholder}
          className={s.field}
          aria-invalid={!!state.error}
          aria-describedby={state.error ? errorId : undefined}
        />
        {state.error && (
          <p id={errorId} role="alert" className={s.error}>
            {state.error}
          </p>
        )}
        <button type="submit" className={`${t.button} ${s.submit}`} disabled={pending}>
          Subscribe
        </button>
      </form>
    </section>
  );
}
