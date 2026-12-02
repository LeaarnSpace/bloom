"use client";

import { Honeypot } from "@/events/components/Honeypot";
import { WhatsAppIcon } from "@/events/components/icons";
import { ROUNDUP_CHANNEL_IDS, ROUNDUP_CHANNELS, useSignup, WHATSAPP_CHANNEL_URL } from "@/events/components/useSignup";
import s from "./roundup.module.css";
import shell from "./shell.module.css";
import t from "./tokens.module.css";

// "card": the Weekly round-up card beside the page title (1638:30313).
// "loop": the one-line email form under "Find what helps your child bloom".
// Both save an email to the sign-up list and thank the visitor in place.
export function RoundupForm({ variant }: { variant: "card" | "loop" }) {
  return variant === "loop" ? <LoopForm /> : <RoundupCard />;
}

function LoopForm() {
  const { state, action, pending, thanks } = useSignup("loop");
  const errorId = "roundup-error-loop";
  if (state.done) {
    return (
      <p role="status" className={shell.formNote}>
        {thanks}
      </p>
    );
  }
  return (
    <form action={action} className={shell.loopForm} noValidate>
      <label className={t.visuallyHidden} htmlFor="loop-email">
        Email address
      </label>
      <input
        id="loop-email"
        name="email"
        type="email"
        required
        autoComplete="email"
        placeholder="Enter your Email"
        className={shell.loopField}
        aria-invalid={!!state.error}
        aria-describedby={state.error ? errorId : undefined}
      />
      <Honeypot />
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

function RoundupCard() {
  const { state, action, pending, channel, setChannel, thanks } = useSignup("roundup");
  const errorId = "roundup-error-card";
  return (
    <section className={s.card} aria-labelledby="roundup-title">
      <p className={t.eyebrow}>WEEKLY ROUND-UP</p>
      <h2 id="roundup-title" className={s.title}>
        Get the week’s events on Friday
      </h2>
      <p className={s.lead}>A short list by email or WhatsApp, matched to your child’s age band and area.</p>
      {state.done ? (
        <p role="status" className={s.done}>
          {thanks}
        </p>
      ) : (
        <form action={action} noValidate>
          {ROUNDUP_CHANNEL_IDS.length > 1 && (
            <div className={s.channels} role="group" aria-label="Get it by">
              {ROUNDUP_CHANNEL_IDS.map((id) => (
                <button
                  key={id}
                  type="button"
                  className={t.chip}
                  aria-pressed={channel === id}
                  onClick={() => setChannel(id)}
                >
                  {ROUNDUP_CHANNELS[id]}
                </button>
              ))}
            </div>
          )}
          {/* Both panels share one spot, so the card keeps its size and the
              button stays put when switching; only the chosen one shows. */}
          <div className={s.panels}>
            <div className={s.panel} data-active={channel === "email" || undefined} inert={channel !== "email"}>
              <div>
                <label className={s.label} htmlFor="roundup-email">
                  EMAIL ADDRESS
                </label>
                <input
                  id="roundup-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                  className={s.field}
                  aria-invalid={!!state.error}
                  aria-describedby={state.error ? errorId : undefined}
                />
                <Honeypot />
                {state.error && (
                  <p id={errorId} role="alert" className={s.error}>
                    {state.error}
                  </p>
                )}
              </div>
              <button type="submit" className={`${t.button} ${s.submit}`} disabled={pending}>
                Subscribe
              </button>
            </div>
            {WHATSAPP_CHANNEL_URL && (
              <div className={s.panel} data-active={channel === "whatsapp" || undefined} inert={channel !== "whatsapp"}>
                {/* The same shape as the email side (a label over a field-sized
                    box), so the two line up and the card has no empty gap. */}
                <div>
                  <p className={s.label}>WHATSAPP CHANNEL</p>
                  <div className={s.channel}>
                    <WhatsAppIcon className={s.channelIcon} />
                    <p>
                      <span className={s.channelName}>Bloom What’s on</span>
                      <span className={s.channelNote}>Join our channel for all the latest updates.</span>
                    </p>
                  </div>
                </div>
                <a
                  href={WHATSAPP_CHANNEL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${t.button} ${s.submit}`}
                >
                  Join on WhatsApp
                </a>
              </div>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
