"use client";

import { useActionState } from "react";
import { CATEGORIES, CITIES, PROVIDER_LIMITS, type Provider, initialFormState, type FormState } from "@bloom/core";
import { ButtonLink, Card, Notice, SelectField, SubmitButton, TextArea, TextField } from "@/ui";
import s from "../listings/listing.module.css";

export function ProviderForm({
  action,
  provider,
  cancelHref,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  provider: Provider;
  cancelHref: string;
}) {
  const [state, formAction] = useActionState(action, initialFormState);
  const e = state.errors ?? {};
  const value = (name: keyof Provider) =>
    state.values ? state.values[name] : (provider[name] as string | number | undefined)?.toString();

  return (
    <form key={state.attempt ?? 0} action={formAction} className={s.form} noValidate>
      {state.message && <Notice tone="error">{state.message}</Notice>}
      <Card>
        <div className={s.fields}>
          <TextField
            name="name"
            label="Business name"
            defaultValue={value("name")}
            maxLength={PROVIDER_LIMITS.name.max}
            error={e.name}
          />
          <TextArea
            name="description"
            label="Description"
            defaultValue={value("description")}
            rows={4}
            maxLength={PROVIDER_LIMITS.description.max}
            error={e.description}
          />
          <div className={s.row}>
            <SelectField name="city" label="City" defaultValue={value("city") ?? ""} error={e.city}>
              {CITIES.map((c) => (
                <option key={c.name}>{c.name}</option>
              ))}
            </SelectField>
            <SelectField name="area" label="Area" defaultValue={value("area") ?? ""} error={e.area}>
              <option value="">Not set</option>
              {CITIES.map((c) => (
                <optgroup key={c.name} label={c.name}>
                  {c.areas.map((a) => (
                    <option key={`${c.name}-${a}`} value={a}>
                      {a}
                    </option>
                  ))}
                </optgroup>
              ))}
            </SelectField>
          </div>
          <SelectField name="category" label="Main category" defaultValue={value("category") ?? ""} error={e.category}>
            <option value="">Not set</option>
            {CATEGORIES.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </SelectField>
          <div className={s.row}>
            <TextField name="phone" label="Phone" type="tel" defaultValue={value("phone")} error={e.phone} />
            <TextField
              name="whatsapp"
              label="WhatsApp (optional)"
              type="tel"
              defaultValue={value("whatsapp")}
              error={e.whatsapp}
            />
          </div>
          <div className={s.row}>
            <TextField
              name="publicEmail"
              label="Public email (optional)"
              type="email"
              defaultValue={value("publicEmail")}
              error={e.publicEmail}
            />
            <TextField
              name="website"
              label="Website (optional)"
              type="url"
              defaultValue={value("website")}
              placeholder="https://"
              error={e.website}
            />
          </div>
          <div className={s.row}>
            <TextField
              name="yearsExperience"
              label="Years of experience"
              inputMode="numeric"
              defaultValue={value("yearsExperience")}
              error={e.yearsExperience}
            />
          </div>
          <TextArea
            name="experienceSummary"
            label="Experience summary (optional)"
            defaultValue={value("experienceSummary")}
            rows={3}
            maxLength={PROVIDER_LIMITS.experienceSummary.max}
            error={e.experienceSummary}
          />
        </div>
      </Card>
      <div className={s.buttons}>
        <SubmitButton>Save changes</SubmitButton>
        <ButtonLink href={cancelHref} variant="secondary">
          Cancel
        </ButtonLink>
      </div>
    </form>
  );
}
