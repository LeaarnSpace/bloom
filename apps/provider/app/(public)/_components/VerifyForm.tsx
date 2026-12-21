"use client";

import { Alert, Button, CodeInput, SubmitButton, TextButton } from "@bloom/app-ui";
import { RESEND_COOLDOWN_MS } from "@bloom/core";
import { useActionState, useCallback, useEffect, useRef, useState } from "react";
import type { VerifyError, VerifyState } from "@/lib/pending-login";
import s from "./AuthForms.module.css";

// Expired is drawn (754:13106); the others reuse its style.
const ERRORS: Record<VerifyError, { title: string; body: string }> = {
  expired: {
    title: "That code has expired",
    body: "Request a new code. You will not lose your place. We will take you back to where you were.",
  },
  wrong: { title: "That code is not right", body: "Check the 6 digits and try again, or request a new code." },
  format: { title: "Enter all 6 digits", body: "The code is the 6-digit number we just sent you." },
  taken: {
    title: "That one is already in use",
    body: "Another Bloom account signs in with it. Use a different email.",
  },
  rate: { title: "Please wait a moment", body: "You can ask for a new code 30 seconds after the last one." },
  locked: { title: "Too many tries", body: "For your safety, this email is paused for a while. Try again later." },
  // The server sends the whole message (it names the support email).
  closed: { title: "This account is closed.", body: "" },
};

function useSecondsLeft(sentAt: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [sentAt]);
  return Math.max(0, Math.ceil((sentAt + RESEND_COOLDOWN_MS - now) / 1000));
}

// Figma verify card (754:12930) and its error state (754:13021).
export function VerifyForm({
  action,
  sentAt: initialSentAt,
  differentLabel,
  startOverAction,
}: {
  action: (prev: VerifyState, form: FormData) => Promise<VerifyState>;
  sentAt: number;
  differentLabel: string;
  startOverAction: () => Promise<void>;
}) {
  const [state, formAction] = useActionState(action, { sentAt: initialSentAt });
  const sentAt = state.sentAt ?? initialSentAt;
  // The page re-renders with the new code's time after a resend, so compare
  // with the time the form first showed.
  const [firstSentAt] = useState(initialSentAt);
  const secondsLeft = useSecondsLeft(sentAt);
  const error = state.error ? ERRORS[state.error] : null;
  // Not a problem with the code: the boxes don't turn red.
  const codeProblem = !!error && state.error !== "rate" && state.error !== "locked" && state.error !== "closed";
  const expired = state.error === "expired";
  // A fresh code clears the boxes (and their red state).
  const resetKey = `${sentAt}`;
  const form = useRef<HTMLFormElement>(null);
  const verifyButton = useRef<HTMLButtonElement>(null);
  // Verify as soon as the last digit is typed or the code is pasted. Submitting
  // through the button sends intent=verify; a disabled button means a check is
  // already running.
  const verifyNow = useCallback(() => {
    const button = verifyButton.current;
    if (button && !button.disabled) form.current?.requestSubmit(button);
  }, []);

  return (
    <>
      <form ref={form} action={formAction} noValidate>
        <p className={s.codeLabel} id="code-label">
          ENTER YOUR CODE
        </p>
        <CodeInput
          key={resetKey}
          invalid={codeProblem}
          describedBy={error ? "code-error" : undefined}
          autoFocus
          onComplete={verifyNow}
        />
        {!expired && (
          <p className={s.resend} aria-live="polite">
            <span>Didn’t get it?</span>
            {secondsLeft > 0 ? (
              <span className={s.countdown}>Resend code in 0:{String(secondsLeft).padStart(2, "0")}</span>
            ) : (
              <button type="submit" name="intent" value="resend" formNoValidate className={s.resendButton}>
                Resend code
              </button>
            )}
          </p>
        )}
        {error && (
          <div className={s.alert} id="code-error">
            {state.message ? <Alert title={state.message} /> : <Alert title={error.title}>{error.body}</Alert>}
          </div>
        )}
        {!error && state.sentAt !== undefined && state.sentAt !== firstSentAt && (
          <div className={s.alert}>
            <Alert tone="success" title="We sent a new code" />
          </div>
        )}
        <div className={s.submit}>
          {expired ? (
            secondsLeft > 0 ? (
              <Button block disabled>
                Resend code in 0:{String(secondsLeft).padStart(2, "0")}
              </Button>
            ) : (
              <SubmitButton block name="intent" value="resend">
                Resend code
              </SubmitButton>
            )
          ) : (
            <SubmitButton ref={verifyButton} block name="intent" value="verify">
              Verify and continue
            </SubmitButton>
          )}
        </div>
      </form>
      <form action={startOverAction} className={s.startOver}>
        <TextButton size="sm" arrow="back">
          {differentLabel}
        </TextButton>
      </form>
    </>
  );
}
