"use client";

import { CATEGORIES, PROVIDER_LIMITS, type FormState, type Location, type Provider } from "@bloom/core";
import { Card, SelectField, TextArea, TextField } from "@/ui";
import { AdminForm, useAdminForm } from "../_components/AdminForm";
import { StateAreaFields } from "../_components/StateAreaFields";
import s from "../_components/forms.module.css";

export function ProviderForm({
  action,
  provider,
  locations,
  cancelHref,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  provider: Provider;
  /** The saved areas of each state (the Areas page). */
  locations: Location[];
  cancelHref: string;
}) {
  const { state, formAction, errors: e, value } = useAdminForm(action);

  return (
    <AdminForm state={state} action={formAction} submitLabel="Save changes" cancelHref={cancelHref}>
      <Card>
        <div className={s.fields}>
          <TextField
            name="name"
            label="Business name"
            defaultValue={value("name", provider.name)}
            maxLength={PROVIDER_LIMITS.name.max}
            error={e.name}
          />
          <TextArea
            name="description"
            label="Description"
            defaultValue={value("description", provider.description)}
            rows={4}
            maxLength={PROVIDER_LIMITS.description.max}
            error={e.description}
          />
          <div className={s.row}>
            <StateAreaFields
              locations={locations}
              state={value("city", provider.city)}
              area={value("area", provider.area)}
              errors={e}
            />
          </div>
          <SelectField
            name="category"
            label="Main category"
            defaultValue={value("category", provider.category) ?? ""}
            error={e.category}
          >
            <option value="">Not set</option>
            {CATEGORIES.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </SelectField>
          <div className={s.row}>
            <TextField
              name="phone"
              label="Phone"
              type="tel"
              defaultValue={value("phone", provider.phone)}
              error={e.phone}
            />
            <TextField
              name="whatsapp"
              label="WhatsApp (optional)"
              type="tel"
              defaultValue={value("whatsapp", provider.whatsapp)}
              error={e.whatsapp}
            />
          </div>
          <div className={s.row}>
            <TextField
              name="publicEmail"
              label="Public email (optional)"
              type="email"
              defaultValue={value("publicEmail", provider.publicEmail)}
              error={e.publicEmail}
            />
            <TextField
              name="website"
              label="Website (optional)"
              type="url"
              defaultValue={value("website", provider.website)}
              placeholder="https://"
              error={e.website}
            />
          </div>
          <div className={s.row}>
            <TextField
              name="yearsExperience"
              label="Years of experience"
              inputMode="numeric"
              defaultValue={value("yearsExperience", provider.yearsExperience)}
              error={e.yearsExperience}
            />
          </div>
          <TextArea
            name="experienceSummary"
            label="Experience summary (optional)"
            defaultValue={value("experienceSummary", provider.experienceSummary)}
            rows={3}
            maxLength={PROVIDER_LIMITS.experienceSummary.max}
            error={e.experienceSummary}
          />
        </div>
      </Card>
    </AdminForm>
  );
}
