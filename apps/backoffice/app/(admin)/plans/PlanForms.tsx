"use client";

import { useActionState } from "react";
import { FEATURE_TEXT_MAX, isGatedFeature, PLAN_NAME_MAX, TRIAL_DAYS_MAX, type Feature, type Plan } from "@bloom/core";
import { SubmitButton, TextField } from "@/ui";
import type { PlanFormState } from "./actions";
import s from "./plans.module.css";

type Save = (state: PlanFormState, formData: FormData) => Promise<PlanFormState>;

function Status({ state }: { state: PlanFormState }) {
  return (
    <span role="status" className={state.error ? s.error : s.done}>
      {state.error ?? state.done ?? ""}
    </span>
  );
}

// One plan: its name, prices, trial length and the features it includes.
export function PlanForm({ plan, features, save }: { plan: Plan; features: Feature[]; save: Save }) {
  const [state, action] = useActionState(save, {});
  const free = plan.key === "free";
  return (
    <form action={action} className={s.form}>
      <div className={s.row}>
        <TextField
          id={`${plan.key}-name`}
          name="name"
          label="Name"
          defaultValue={plan.name}
          maxLength={PLAN_NAME_MAX}
          required
        />
        <TextField
          id={`${plan.key}-priceMonthly`}
          name="priceMonthly"
          label="Monthly price (₦)"
          inputMode="numeric"
          defaultValue={plan.priceMonthly ?? ""}
          hint="Blank for free."
        />
        <TextField
          id={`${plan.key}-priceYearly`}
          name="priceYearly"
          label="Yearly price (₦)"
          inputMode="numeric"
          defaultValue={plan.priceYearly ?? ""}
          hint="Blank for none."
        />
      </div>
      {/* Free has no trial. Off: providers aren't told about one and staff can't start one. */}
      {!free && (
        <fieldset className={s.trial}>
          <legend className={s.legend}>Free trial</legend>
          <label className={s.check}>
            <input type="checkbox" name="trialsOffered" defaultChecked={plan.trialsOffered} />
            <span>Offer a free trial of {plan.name}</span>
          </label>
          <TextField
            id={`${plan.key}-trialDays`}
            name="trialDays"
            label="Usual length (days)"
            inputMode="numeric"
            defaultValue={plan.trialDays || ""}
            hint={`Shown to providers, and what a trial started here lasts unless you change it. 1 to ${TRIAL_DAYS_MAX}.`}
          />
        </fieldset>
      )}
      <fieldset className={s.features}>
        <legend className={s.legend}>Includes</legend>
        {features.map((f) => (
          <label key={f.key} className={s.check}>
            <input type="checkbox" name="feature" value={f.key} defaultChecked={plan.features.includes(f.key)} />
            <span>
              {f.name}
              {!isGatedFeature(f.key) && <span className={s.listed}> · shown on the plans page only</span>}
            </span>
          </label>
        ))}
      </fieldset>
      <div className={s.buttons}>
        <SubmitButton>Save {plan.name}</SubmitButton>
        <Status state={state} />
      </div>
    </form>
  );
}

// A feature's name and description, as providers see them on the plans page.
export function FeatureForm({ feature, save }: { feature: Feature; save: Save }) {
  const [state, action] = useActionState(save, {});
  return (
    <form action={action} className={s.featureForm}>
      <TextField
        id={`feature-${feature.key}-name`}
        name="name"
        label="Name"
        defaultValue={feature.name}
        maxLength={FEATURE_TEXT_MAX}
        required
        hint={feature.key}
      />
      <TextField
        id={`feature-${feature.key}-description`}
        name="description"
        label="Description"
        defaultValue={feature.description}
        maxLength={FEATURE_TEXT_MAX}
      />
      <div className={s.buttons}>
        <SubmitButton size="sm" variant="secondary">
          Save
        </SubmitButton>
        <Status state={state} />
      </div>
    </form>
  );
}
