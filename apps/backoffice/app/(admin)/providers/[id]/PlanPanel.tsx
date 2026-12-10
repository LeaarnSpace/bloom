"use client";

import { useActionState, useState } from "react";
import { findPlan, trialOffer, TRIAL_DAYS_MAX, type Plan, type PlanKey } from "@bloom/core";
import { SubmitButton, TextArea } from "@/ui";
import type { PlanFormState } from "../../plans/actions";
import s from "./plan.module.css";

// Puts the provider on a plan: Free, a plan, or a trial of one for some days.
export function PlanForm({
  plans,
  current,
  save,
}: {
  /** The paid plans (everything but Free). */
  plans: Plan[];
  /** What they're on now, as the form's choice ("free", "pro:active", "pro:trial"). */
  current: string;
  save: (state: PlanFormState, formData: FormData) => Promise<PlanFormState>;
}) {
  // React resets a form after its action, back to the values it was drawn
  // with. So the form is drawn afresh after each save (key), showing what was
  // just sent: saved, or still there to fix if it was refused.
  const [choice, setChoice] = useState(current);
  const [state, action] = useActionState(async (previous: Shown, formData: FormData): Promise<Shown> => {
    const result = await save(previous, formData);
    const sent = String(formData.get("choice") ?? current);
    setChoice(sent);
    return {
      ...result,
      choice: sent,
      trialDays: String(formData.get("trialDays") ?? ""),
      note: result.error ? String(formData.get("note") ?? "") : "",
      saves: (previous.saves ?? 0) + 1,
    };
  }, {});
  const shown = state.choice ?? current;
  const [plan, mode] = choice.split(":") as [PlanKey, string | undefined];
  const usualDays = trialOffer(findPlan({ plans }, plan) ?? { trialsOffered: false, trialDays: 0 }) ?? 7;
  return (
    <form key={state.saves ?? 0} action={action} className={s.form}>
      <fieldset className={s.choices}>
        <legend className={s.legend}>Change plan</legend>
        <Choice value="free" shown={shown} onChoose={setChoice} label="Free" />
        {plans.map((p) => (
          <div key={p.key} className={s.pair}>
            {/* Only plans with trials turned on (Plans page). */}
            {trialOffer(p) && (
              <Choice value={`${p.key}:trial`} shown={shown} onChoose={setChoice} label={`${p.name} trial`} />
            )}
            <Choice value={`${p.key}:active`} shown={shown} onChoose={setChoice} label={`${p.name}, no end date`} />
          </div>
        ))}
      </fieldset>
      {mode === "trial" && (
        // Keyed so switching plans offers that plan's usual length.
        <label key={plan} className={s.days}>
          <span>Trial length</span>
          <input
            name="trialDays"
            inputMode="numeric"
            defaultValue={state.error && shown === choice ? state.trialDays : usualDays}
            maxLength={3}
            className={s.daysInput}
            aria-describedby="trial-days-hint"
          />
          <span id="trial-days-hint" className={s.muted}>
            days, from now (up to {TRIAL_DAYS_MAX})
          </span>
        </label>
      )}
      <TextArea
        id="plan-note"
        name="note"
        label="Note (optional)"
        rows={2}
        maxLength={300}
        defaultValue={state.note}
        hint="Why, for the team. Providers don’t see it."
      />
      <div className={s.buttons}>
        <SubmitButton>Save plan</SubmitButton>
        <span role="status" className={state.error ? s.error : s.done}>
          {state.error ?? state.done ?? ""}
        </span>
      </div>
    </form>
  );
}

type Shown = PlanFormState & { choice?: string; trialDays?: string; note?: string; saves?: number };

function Choice({
  value,
  shown,
  onChoose,
  label,
}: {
  value: string;
  /** The choice the form was drawn with. */
  shown: string;
  onChoose: (value: string) => void;
  label: string;
}) {
  return (
    <label className={s.choice}>
      <input
        type="radio"
        name="choice"
        value={value}
        defaultChecked={shown === value}
        onChange={() => onChoose(value)}
      />
      {label}
    </label>
  );
}
