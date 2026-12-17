"use client";

import {
  Alert,
  ButtonLink,
  ButtonRow,
  Card,
  FieldRow,
  FormHint,
  FormSectionLabel,
  SelectField,
  TextAreaField,
  TextField,
  type SelectOptions,
} from "@bloom/app-ui";
import { useActionState } from "react";
import { SubmitButton } from "@/app/_components/SubmitButton";
import { useFormVersion } from "@/app/_components/useFormVersion";
import { PROVIDER_LIMITS, initialFormState, type FormState } from "@bloom/core";
import f from "@/app/_components/formParts.module.css";
import s from "./profile.module.css";

export interface ProfileFormValues {
  name: string;
  category: string;
  description: string;
  phone: string;
  whatsappMode: "same" | "other";
  whatsapp: string;
  publicEmail: string;
  website: string;
  area: string;
}

// Figma 439:9206 "Form" (create profile) and 1209:2 (editing).
export function ProfileForm({
  action,
  initial,
  editing,
  areaLabel,
  options,
}: {
  action: (prev: FormState, form: FormData) => Promise<FormState>;
  initial: ProfileFormValues;
  editing: boolean;
  areaLabel: string;
  options: { categories: SelectOptions; areas: SelectOptions };
}) {
  const [state, formAction] = useActionState(action, initialFormState);
  const version = useFormVersion(state);
  // After a failed submit, show what was typed rather than the saved values.
  const v = { ...initial, ...state.values } as ProfileFormValues;
  const e = state.errors ?? {};

  return (
    <Card key={version} variant="form" as="form" action={formAction} noValidate className={s.form}>
      {editing && (
        <Alert tone="info">
          You are editing details you already submitted. Changes save to your profile and nothing else is reset.
        </Alert>
      )}
      <TextField
        label="Provider or business name"
        name="name"
        defaultValue={v.name}
        error={e.name}
        autoComplete="organization"
        required
        maxLength={PROVIDER_LIMITS.name.max}
      />
      <SelectField
        label="Service category"
        name="category"
        defaultValue={v.category}
        error={e.category}
        options={options.categories}
        placeholder="Choose a category"
      />
      <TextAreaField
        label="About you"
        name="description"
        defaultValue={v.description}
        error={e.description}
        maxLength={PROVIDER_LIMITS.description.max}
        placeholder="Who you teach, what children will gain, and how sessions run."
      />
      <hr className={f.divider} />
      <FormSectionLabel>CONTACT DETAILS</FormSectionLabel>
      <FieldRow>
        <TextField
          label="Phone number"
          name="phone"
          type="tel"
          defaultValue={v.phone}
          error={e.phone}
          autoComplete="tel"
          placeholder="0801 234 5678"
        />
        <SelectField
          label="WhatsApp number"
          name="whatsappMode"
          defaultValue={v.whatsappMode}
          options={[
            { value: "same", label: "Same as phone" },
            { value: "other", label: "A different number" },
          ]}
        />
      </FieldRow>
      {/* Shown only when "A different number" is chosen (CSS :has, no script needed). */}
      <div className={s.conditional}>
        <TextField
          label="WhatsApp number"
          name="whatsapp"
          type="tel"
          defaultValue={v.whatsapp}
          error={e.whatsapp}
          placeholder="0801 234 5678"
        />
      </div>
      <TextField
        label="Public email"
        name="publicEmail"
        type="email"
        defaultValue={v.publicEmail}
        error={e.publicEmail}
        autoComplete="email"
        placeholder="hello@yourprogramme.com"
      />
      <TextField
        label="Website or link (optional)"
        name="website"
        type="url"
        inputMode="url"
        defaultValue={v.website}
        error={e.website}
        placeholder="https://yourprogramme.com"
      />
      <FormHint>
        Parents can visit this from your profile and listings. A website, Instagram or Facebook page works.
      </FormHint>
      <SelectField
        label={areaLabel}
        name="area"
        defaultValue={v.area}
        error={e.area}
        options={options.areas}
        placeholder="Choose your area"
      />
      {state.message && <Alert title={state.message} />}
      <ButtonRow>
        {editing ? (
          <>
            <SubmitButton name="intent" value="save">
              Save and return to preview
            </SubmitButton>
            <ButtonLink href="/profile/preview" variant="secondary">
              Cancel
            </ButtonLink>
          </>
        ) : (
          <>
            <SubmitButton name="intent" value="continue">
              Save and continue
            </SubmitButton>
            <SubmitButton name="intent" value="later" variant="secondary">
              Save and finish later
            </SubmitButton>
          </>
        )}
      </ButtonRow>
    </Card>
  );
}
