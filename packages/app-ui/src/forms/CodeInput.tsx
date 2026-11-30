"use client";

import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";
import s from "./Choice.module.css";

// Figma code boxes (754:12930): six 64px boxes. Typing advances, backspace
// steps back, pasting (or the phone's one-time-code autofill) fills all boxes.
// The value posts as one hidden field. `onComplete` runs once the last box is
// filled, after the hidden field has the full code, so the form can submit.
export function CodeInput({
  name = "code",
  length = 6,
  label = "Verification code",
  invalid,
  describedBy,
  autoFocus,
  onComplete,
}: {
  name?: string;
  length?: number;
  label?: string;
  invalid?: boolean;
  describedBy?: string;
  autoFocus?: boolean;
  onComplete?: (code: string) => void;
}) {
  const [digits, setDigits] = useState<string[]>(() => Array(length).fill(""));
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  // Set by the visitor's own edits, so a full code only fires onComplete once
  // per change (not on re-renders).
  const edited = useRef(false);
  const code = digits.join("");

  useEffect(() => {
    if (!edited.current) return;
    edited.current = false;
    if (code.length === length) onComplete?.(code);
  }, [code, length, onComplete]);

  const update = (next: string[]) => {
    edited.current = true;
    setDigits(next);
  };

  const fill = (start: number, chars: string) => {
    const next = [...digits];
    let i = start;
    for (const c of chars.replace(/\D/g, "")) {
      if (i >= length) break;
      next[i++] = c;
    }
    update(next);
    refs.current[Math.min(i, length - 1)]?.focus();
  };

  const onKeyDown = (i: number) => (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) {
      e.preventDefault();
      const next = [...digits];
      next[i - 1] = "";
      update(next);
      refs.current[i - 1]?.focus();
    } else if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
    else if (e.key === "ArrowRight" && i < length - 1) refs.current[i + 1]?.focus();
  };

  const onPaste = (i: number) => (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    fill(i, e.clipboardData.getData("text"));
  };

  return (
    <fieldset className={s.code} aria-describedby={describedBy}>
      <legend className="visually-hidden">{label}</legend>
      <input type="hidden" name={name} value={code} />
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          className={s.codeBox}
          value={d}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={length}
          aria-label={`Digit ${i + 1} of ${length}`}
          aria-invalid={invalid || undefined}
          autoFocus={autoFocus && i === 0}
          onChange={(e) => {
            let v = e.target.value.replace(/\D/g, "");
            // Typing into a box that already has a digit: keep the new one.
            if (v.length === 2 && digits[i]) v = v[0] === digits[i] ? v[1]! : v[0]!;
            if (v.length > 1) return fill(i, v);
            const next = [...digits];
            next[i] = v;
            update(next);
            if (v && i < length - 1) refs.current[i + 1]?.focus();
          }}
          onKeyDown={onKeyDown(i)}
          onPaste={onPaste(i)}
          onFocus={(e) => e.target.select()}
        />
      ))}
    </fieldset>
  );
}
