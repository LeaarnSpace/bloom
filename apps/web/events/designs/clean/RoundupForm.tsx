"use client";

import { homeCopy } from "@bloom/designs/content";
import { Honeypot } from "@bloom/designs/honeypot";
import { RoundupSignup } from "@/events/components/RoundupSignup";
import { useSignup } from "@/events/components/useSignup";
import s from "./roundup.module.css";
import shell from "@/site/designs/clean/shell.module.css";
import t from "@/site/designs/clean/tokens.module.css";

// The round-up card in clean's look.
const CARD = {
  root: s.card,
  eyebrow: t.eyebrow,
  title: s.title,
  lead: s.lead,
  done: s.done,
  channels: s.channels,
  chip: `${t.chip} ${s.chip}`,
  check: s.check,
  doneMark: s.doneMark,
  panels: s.panels,
  panel: s.panel,
  label: s.label,
  input: s.field,
  error: s.error,
  button: `${t.button} ${s.submit}`,
  channel: s.channel,
  channelIcon: s.channelIcon,
  channelName: s.channelName,
  channelNote: s.channelNote,
};

// "card": the Weekly round-up card beside the page title (1638:30313).
// "loop": the one-line email form under "Find what helps your child bloom".
// Both save an email to the sign-up list and thank the visitor in place.
export function RoundupForm({ variant }: { variant: "card" | "loop" }) {
  return variant === "loop" ? <LoopForm /> : <RoundupSignup classes={CARD} />;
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
        placeholder={homeCopy.loopPlaceholder}
        className={shell.loopField}
        aria-invalid={!!state.error}
        aria-describedby={state.error ? errorId : undefined}
      />
      <Honeypot />
      <button type="submit" className={`${t.button} ${shell.loopButton}`} disabled={pending}>
        {homeCopy.loopButton}
      </button>
      {state.error && (
        <p id={errorId} role="alert" className={shell.formNote}>
          {state.error}
        </p>
      )}
    </form>
  );
}
