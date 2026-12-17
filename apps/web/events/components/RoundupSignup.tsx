"use client";

import { useId } from "react";
import { Honeypot } from "@bloom/designs/honeypot";
import { CheckIcon, DoneIcon, WhatsAppIcon } from "@/site/components/icons";
import { ROUNDUP_CHANNEL_IDS, ROUNDUP_CHANNELS, useSignup, WHATSAPP_CHANNEL_URL } from "./useSignup";

interface RoundupClasses {
  root?: string;
  eyebrow?: string;
  /** Wraps the title and lead when given (warm). */
  intro?: string;
  title?: string;
  lead?: string;
  done?: string;
  form?: string;
  channels?: string;
  chip?: string;
  /** A ✓ in each channel chip; the design shows it on the chosen one (clean). */
  check?: string;
  /** Given, the thank-you is "You’re on the list" under a round ✓ (clean 1939:33567). */
  doneMark?: string;
  panels?: string;
  panel?: string;
  field?: string;
  label?: string;
  input?: string;
  error?: string;
  button?: string;
  channel?: string;
  channelIcon?: string;
  channelName?: string;
  channelNote?: string;
}

// The "Weekly round-up" card in both designs (clean 1638:30313, warm 1884:39347):
// an email on the round-up list, thanked in place, or a link to the WhatsApp
// channel. Each design supplies its look.
export function RoundupSignup({ classes: c }: { classes: RoundupClasses }) {
  const { state, action, pending, channel, setChannel, thanks } = useSignup("roundup");
  // Unique per card: a design may draw the card twice (one per screen size).
  const id = useId();
  const [titleId, emailId, errorId] = [`${id}title`, `${id}email`, `${id}error`];
  const heading = (
    <>
      <h2 id={titleId} className={c.title}>
        Get the week’s events on Friday
      </h2>
      <p className={c.lead}>A short list by email or WhatsApp, matched to your child’s age band and area.</p>
    </>
  );
  if (state.done && c.doneMark) {
    return (
      <section className={c.root} aria-labelledby={titleId}>
        <span className={c.doneMark} aria-hidden>
          <CheckIcon />
        </span>
        <p className={c.eyebrow}>WEEKLY ROUND-UP</p>
        <div role="status">
          <h2 id={titleId} className={c.title}>
            You’re on the list
          </h2>
          <p className={c.lead}>Your first round-up arrives on Friday, matched to your child’s age band.</p>
        </div>
      </section>
    );
  }
  return (
    <section className={c.root} aria-labelledby={titleId}>
      <p className={c.eyebrow}>WEEKLY ROUND-UP</p>
      {c.intro ? <div className={c.intro}>{heading}</div> : heading}
      {state.done ? (
        <p role="status" className={c.done}>
          {thanks}
        </p>
      ) : (
        <form action={action} className={c.form} noValidate>
          {ROUNDUP_CHANNEL_IDS.length > 1 && (
            <div className={c.channels} role="group" aria-label="Get it by">
              {ROUNDUP_CHANNEL_IDS.map((id) => (
                <button
                  key={id}
                  type="button"
                  className={c.chip}
                  aria-pressed={channel === id}
                  onClick={() => setChannel(id)}
                >
                  {c.check && <DoneIcon className={c.check} />}
                  {ROUNDUP_CHANNELS[id]}
                </button>
              ))}
            </div>
          )}
          {/* Both panels share one spot, so the card keeps its size and the
              button stays put when switching; only the chosen one shows. */}
          <div className={c.panels}>
            <div className={c.panel} data-active={channel === "email" || undefined} inert={channel !== "email"}>
              <div className={c.field}>
                <label className={c.label} htmlFor={emailId}>
                  EMAIL ADDRESS
                </label>
                <input
                  id={emailId}
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                  className={c.input}
                  aria-invalid={!!state.error}
                  aria-describedby={state.error ? errorId : undefined}
                />
                <Honeypot />
                {state.error && (
                  <p id={errorId} role="alert" className={c.error}>
                    {state.error}
                  </p>
                )}
              </div>
              <button type="submit" className={c.button} disabled={pending}>
                Subscribe
              </button>
            </div>
            {WHATSAPP_CHANNEL_URL && (
              <div className={c.panel} data-active={channel === "whatsapp" || undefined} inert={channel !== "whatsapp"}>
                {/* The same shape as the email side (a label over a field-sized
                    box), so the two line up and the card has no empty gap. */}
                <div className={c.field}>
                  <p className={c.label}>WHATSAPP CHANNEL</p>
                  <div className={c.channel}>
                    <WhatsAppIcon className={c.channelIcon} />
                    <p>
                      <span className={c.channelName}>Bloom What’s on</span>
                      <span className={c.channelNote}>Join our channel for all the latest updates.</span>
                    </p>
                  </div>
                </div>
                <a href={WHATSAPP_CHANNEL_URL} target="_blank" rel="noopener noreferrer" className={c.button}>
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
