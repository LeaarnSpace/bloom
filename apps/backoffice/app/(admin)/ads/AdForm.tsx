"use client";

import { useActionState, useEffect, useState } from "react";
import { AD_IMAGE_MAX_BYTES, AD_IMAGE_TYPES, AD_SLOTS, type Ad } from "@bloom/core";
import { initialFormState, type FormState } from "@/lib/form";
import { ButtonLink, Card, CardHeader, Notice, SelectField, SubmitButton, TextArea, TextField } from "@/ui";
import s from "./ads.module.css";

// Adding or editing a sponsored ad: the picture and its link, where and when
// it shows, and who it's for.
export function AdForm({
  action,
  ad,
  imageSrc,
  cancelHref,
  today,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  ad?: Ad;
  /** The current picture, when editing. */
  imageSrc?: string;
  cancelHref: string;
  today: string;
}) {
  const [state, formAction] = useActionState(action, initialFormState);
  const v = state.values;
  const e = state.fieldErrors ?? {};
  // After a failed submit show what was typed; otherwise the saved ad.
  const value = (name: string, saved?: string) => (v ? v[name] : saved);
  const [preview, setPreview] = useState<string>();
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);
  const slot = AD_SLOTS.find((x) => x.id === (value("slot", ad?.slot) ?? AD_SLOTS[0].id)) ?? AD_SLOTS[0];
  const shown = preview ?? imageSrc;

  return (
    <form key={state.attempt ?? 0} action={formAction} className={s.form} noValidate>
      {state.error && <Notice tone="error">{state.error}</Notice>}

      <Card aria-labelledby="creative">
        <CardHeader id="creative" eyebrow="1" title="The ad" />
        <div className={s.fields}>
          {shown && (
            <figure className={s.preview}>
              <figcaption className={s.previewLabel}>{preview ? "New picture" : "Current picture"}</figcaption>
              {/* A local preview or an admin-only route, so not next/image. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={shown} alt="" className={s.creative} />
            </figure>
          )}
          <TextField
            name="image"
            type="file"
            accept={AD_IMAGE_TYPES.join(",")}
            label={ad ? "Replace the picture" : "Picture"}
            hint={`JPG, PNG or WebP, under ${AD_IMAGE_MAX_BYTES / 1024 / 1024} MB. Best at ${slot.width} × ${slot.height} pixels; other shapes are cropped to fit, as above.${ad && (ad.status === "approved" || ad.status === "paused") ? " A new picture sends the ad back for review." : ""}`}
            error={e.image}
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              setPreview(file ? URL.createObjectURL(file) : undefined);
            }}
          />
          <TextField
            name="altText"
            label="What the picture says"
            hint="Read out to parents using a screen reader, e.g. “Make it easy and fun with us. Visit our store.”"
            defaultValue={value("altText", ad?.altText)}
            error={e.altText}
            maxLength={200}
          />
          <TextField
            name="linkUrl"
            type="url"
            label="Where a click goes"
            hint="A full https:// link to the advertiser’s page."
            defaultValue={value("linkUrl", ad?.linkUrl)}
            error={e.linkUrl}
          />
        </div>
      </Card>

      <Card aria-labelledby="placement">
        <CardHeader id="placement" eyebrow="2" title="Where and when" />
        <div className={s.fields}>
          <SelectField name="slot" label="Shows on" defaultValue={slot.id} error={e.slot}>
            {AD_SLOTS.map((x) => (
              <option key={x.id} value={x.id}>
                {x.label}
              </option>
            ))}
          </SelectField>
          <div className={s.row}>
            <TextField
              name="startsOn"
              type="date"
              label="First day"
              defaultValue={value("startsOn", ad?.startsOn) ?? today}
              error={e.startsOn}
            />
            <TextField
              name="endsOn"
              type="date"
              label="Last day"
              hint="Included. Days are in Lagos time."
              defaultValue={value("endsOn", ad?.endsOn)}
              error={e.endsOn}
            />
          </div>
        </div>
      </Card>

      <Card aria-labelledby="advertiser">
        <CardHeader id="advertiser" eyebrow="3" title="Advertiser" />
        <div className={s.fields}>
          <div className={s.row}>
            <TextField
              name="advertiser"
              label="Advertiser"
              defaultValue={value("advertiser", ad?.advertiser)}
              error={e.advertiser}
              maxLength={120}
            />
            <TextField
              name="name"
              label="Name for this ad"
              hint="For the team only, e.g. “Mom & Baby Shop, December”."
              defaultValue={value("name", ad?.name)}
              error={e.name}
              maxLength={120}
            />
          </div>
          <TextField
            name="contactEmail"
            type="email"
            label="Contact email"
            hint="Optional. Never shown on the site."
            defaultValue={value("contactEmail", ad?.contactEmail)}
            error={e.contactEmail}
          />
          <TextArea
            name="notes"
            label="Notes"
            hint="Optional. The deal, invoice number, anything the team should know."
            rows={3}
            maxLength={2000}
            defaultValue={value("notes", ad?.notes)}
            error={e.notes}
          />
        </div>
      </Card>

      <div className={s.buttons}>
        <SubmitButton>{ad ? "Save changes" : "Add ad"}</SubmitButton>
        <ButtonLink href={cancelHref} variant="secondary">
          Cancel
        </ButtonLink>
      </div>
    </form>
  );
}
