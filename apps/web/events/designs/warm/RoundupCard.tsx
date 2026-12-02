"use client";

import { Honeypot } from "@/events/components/Honeypot";
import { WhatsAppIcon } from "@/events/components/icons";
import { ROUNDUP_CHANNEL_IDS, ROUNDUP_CHANNELS, useSignup, WHATSAPP_CHANNEL_URL } from "@/events/components/useSignup";
import s from "./landing.module.css";
import t from "./tokens.module.css";

// "Subscribe card" in the hero (Figma 1884:39347). Email goes on the round-up
// list and is thanked in place; WhatsApp is a link to the channel.
export function RoundupCard() {
  const { state, action, pending, channel, setChannel, thanks } = useSignup("roundup");
  const errorId = "warm-roundup-error";
  return (
    <section className={s.subscribe} aria-labelledby="warm-roundup-title">
      <p className={s.subscribeEyebrow}>WEEKLY ROUND-UP</p>
      <div className={s.subscribeIntro}>
        <h2 id="warm-roundup-title" className={s.subscribeTitle}>
          Get the week’s events on Friday
        </h2>
        <p className={s.subscribeLead}>A short list by email or WhatsApp, matched to your child’s age band and area.</p>
      </div>
      {state.done ? (
        <p role="status" className={s.subscribeDone}>
          {thanks}
        </p>
      ) : (
        <form action={action} className={s.subscribeForm} noValidate>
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
          <div className={s.subscribePanels}>
            <div
              className={s.subscribePanel}
              data-active={channel === "email" || undefined}
              inert={channel !== "email"}
            >
              <div className={s.field}>
                <label className={s.fieldLabel} htmlFor="warm-roundup-email">
                  EMAIL ADDRESS
                </label>
                <input
                  id="warm-roundup-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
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
              <Honeypot />
              <button type="submit" className={`${t.button} ${s.subscribeButton}`} disabled={pending}>
                Subscribe
              </button>
            </div>
            {WHATSAPP_CHANNEL_URL && (
              <div
                className={s.subscribePanel}
                data-active={channel === "whatsapp" || undefined}
                inert={channel !== "whatsapp"}
              >
                {/* As on clean: the same shape as the email side (a label over a
                    field-sized box), so the two line up with no empty gap. */}
                <div className={s.field}>
                  <p className={s.fieldLabel}>WHATSAPP CHANNEL</p>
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
                  className={`${t.button} ${s.subscribeButton}`}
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
