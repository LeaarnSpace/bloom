"use client";

import { useActionState } from "react";
import {
  AGE_BANDS,
  CATEGORIES,
  CITIES,
  FREQUENCIES,
  GROUP_SIZES,
  LISTING_FORMAT_LABELS,
  LISTING_LIMITS,
  LISTING_STEP_LABELS,
  PRICE_BASIS_LABELS,
  SEASONS,
  WEEKDAYS,
  WEEKDAY_SHORT_LABELS,
  initialFormState,
  type FormState,
  type Listing,
} from "@bloom/core";
import { FREQUENCY_LABELS } from "@/lib/listing-labels";
import {
  ButtonLink,
  Card,
  CardHeader,
  Checkbox,
  ChoiceGroup,
  Notice,
  SelectField,
  SubmitButton,
  TextArea,
  TextField,
} from "@/ui";
import s from "./listing.module.css";

export interface ProviderOption {
  id: string;
  name: string;
  status: string;
}

// Admin form for creating a listing on behalf of a provider, or editing one.
// Covers every step of the provider app's add-listing flow on one page; the
// uploaded cover and price list are kept as they are.
export function ListingForm({
  action,
  listing,
  providers,
  providerId,
  cancelHref,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  listing?: Listing;
  // Choices for a new listing; omitted when editing (the provider is fixed).
  providers?: ProviderOption[];
  providerId?: string;
  cancelHref: string;
}) {
  const [state, formAction] = useActionState(action, initialFormState);
  const v = state.values;
  const e = state.errors ?? {};
  // After a failed submit show what was typed; otherwise the saved listing.
  const value = (name: string, saved?: string | number) =>
    v ? v[name] : saved === undefined ? undefined : String(saved);
  const values = (name: string, saved?: readonly string[]) => (v ? (v[name]?.split(",") ?? []) : [...(saved ?? [])]);
  const schedule = listing?.schedule;
  const recurring = schedule?.kind === "recurring" ? schedule : undefined;
  const oneOff = schedule?.kind === "one_off" ? schedule : undefined;

  return (
    <form key={state.attempt ?? 0} action={formAction} className={s.form} noValidate>
      {state.message && <Notice tone="error">{state.message}</Notice>}

      <Card aria-labelledby="step-basics">
        <CardHeader id="step-basics" eyebrow="Step 1" title={LISTING_STEP_LABELS.basics} />
        <div className={s.fields}>
          {providers && (
            <SelectField
              name="providerId"
              label="Provider"
              defaultValue={value("providerId", providerId) ?? ""}
              error={e.providerId}
            >
              <option value="" disabled>
                Choose a provider…
              </option>
              {providers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.status === "approved" ? "" : ` (${p.status})`}
                </option>
              ))}
            </SelectField>
          )}
          <TextField
            name="title"
            label="Activity title"
            defaultValue={value("title", listing?.title)}
            maxLength={LISTING_LIMITS.title.max}
            error={e.title}
          />
          <div className={s.row}>
            <SelectField
              name="category"
              label="Category"
              defaultValue={value("category", listing?.category) ?? ""}
              error={e.category}
            >
              <option value="" disabled>
                Choose…
              </option>
              {CATEGORIES.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </SelectField>
            <TextField
              name="tags"
              label="Search tags (optional)"
              defaultValue={value("tags", listing?.tags?.join(", "))}
              hint={`Up to ${LISTING_LIMITS.tags.count}, separated with commas, e.g. swimming, water safety.`}
              error={e.tags}
            />
          </div>
          <TextArea
            name="description"
            label="Description"
            defaultValue={value("description", listing?.description)}
            rows={5}
            maxLength={LISTING_LIMITS.description.max}
            error={e.description}
          />
          <div className={s.row}>
            <TextField
              name="websiteUrl"
              label="Programme page (optional)"
              type="url"
              defaultValue={value("websiteUrl", listing?.websiteUrl)}
              placeholder="https://"
              error={e.websiteUrl}
            />
            <TextField
              name="imageUrl"
              label="Cover image URL (optional)"
              type="url"
              defaultValue={value("imageUrl", listing?.imageUrl)}
              placeholder="https://"
              hint={listing?.cover ? `Uploaded cover “${listing.cover.name}” is kept.` : undefined}
              error={e.imageUrl}
            />
          </div>
        </div>
      </Card>

      <Card aria-labelledby="step-audience">
        <CardHeader id="step-audience" eyebrow="Step 2" title={LISTING_STEP_LABELS.audience} />
        <div className={s.fields}>
          <ChoiceGroup
            name="ageBands"
            legend="Age range"
            type="checkbox"
            options={AGE_BANDS.map((b) => ({ value: b.id, label: `${b.min}–${b.max} years` }))}
            defaultValue={values("ageBands", listing?.ageBands)}
          />
          <div className={s.row}>
            <SelectField
              name="format"
              label="Format"
              defaultValue={value("format", listing?.format) ?? ""}
              error={e.format}
            >
              <option value="">Not set</option>
              {Object.entries(LISTING_FORMAT_LABELS).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </SelectField>
            <SelectField
              name="groupSize"
              label="Group size"
              defaultValue={value("groupSize", listing?.groupSize) ?? ""}
              error={e.groupSize}
            >
              <option value="">Not set</option>
              {GROUP_SIZES.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </SelectField>
          </div>
          <div className={s.row}>
            <SelectField name="city" label="City" defaultValue={value("city", listing?.city) ?? ""} error={e.city}>
              <option value="" disabled>
                Choose…
              </option>
              {CITIES.map((c) => (
                <option key={c.name}>{c.name}</option>
              ))}
            </SelectField>
            <SelectField name="area" label="Area" defaultValue={value("area", listing?.area) ?? ""} error={e.area}>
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
          <TextField
            name="address"
            label="Venue address"
            defaultValue={value("address", listing?.address)}
            hint="Required for venue listings."
            maxLength={LISTING_LIMITS.address.max}
            error={e.address}
          />
        </div>
      </Card>

      <Card aria-labelledby="step-schedule">
        <CardHeader id="step-schedule" eyebrow="Step 3" title={LISTING_STEP_LABELS.schedule} />
        <div className={s.fields}>
          <div className={s.row}>
            <SelectField
              name="season"
              label="Season"
              defaultValue={value("season", listing?.season) ?? ""}
              error={e.season}
            >
              <option value="">Not set</option>
              {SEASONS.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </SelectField>
            <SelectField
              name="scheduleKind"
              label="Sessions"
              defaultValue={value("scheduleKind", schedule?.kind) ?? ""}
            >
              <option value="">Not set yet</option>
              <option value="recurring">Repeats (fill in “Repeating sessions”)</option>
              <option value="one_off">One day (fill in “One-day event”)</option>
            </SelectField>
          </div>
          <fieldset className={s.subsection}>
            <legend className={s.subheading}>Repeating sessions</legend>
            <ChoiceGroup
              name="days"
              legend="Days"
              type="checkbox"
              options={WEEKDAYS.map((d) => ({ value: d, label: WEEKDAY_SHORT_LABELS[d] }))}
              defaultValue={values("days", recurring?.days)}
              error={e.days}
            />
            <div className={s.row}>
              <TextField
                name="startTime"
                label="Starts"
                type="time"
                defaultValue={value("startTime", recurring?.startTime)}
                error={e.startTime}
              />
              <TextField
                name="endTime"
                label="Ends"
                type="time"
                defaultValue={value("endTime", recurring?.endTime)}
                error={e.endTime}
              />
            </div>
            <div className={s.row}>
              <TextField
                name="firstSession"
                label="First session"
                type="date"
                defaultValue={value("firstSession", recurring?.firstSession)}
                error={e.firstSession}
              />
              <TextField
                name="lastSession"
                label="Last session (optional)"
                type="date"
                defaultValue={value("lastSession", recurring?.lastSession)}
                error={e.lastSession}
              />
            </div>
            <SelectField
              name="frequency"
              label="How often"
              defaultValue={value("frequency", recurring?.frequency) ?? ""}
              error={e.frequency}
            >
              <option value="">Choose…</option>
              {FREQUENCIES.map((f) => (
                <option key={f} value={f}>
                  {FREQUENCY_LABELS[f]}
                </option>
              ))}
            </SelectField>
          </fieldset>
          <fieldset className={s.subsection}>
            <legend className={s.subheading}>One-day event</legend>
            <div className={s.row}>
              <TextField
                name="date"
                label="Date"
                type="date"
                defaultValue={value("date", oneOff?.date)}
                error={e.date}
              />
              <TextField
                name="oneOffStartTime"
                label="Starts"
                type="time"
                defaultValue={value("oneOffStartTime", oneOff?.startTime)}
                error={e.oneOffStartTime}
              />
            </div>
            <TextField
              name="durationMinutes"
              label="Length in minutes"
              inputMode="numeric"
              defaultValue={value("durationMinutes", oneOff?.durationMinutes)}
              error={e.durationMinutes}
            />
          </fieldset>
        </div>
      </Card>

      <Card aria-labelledby="step-price">
        <CardHeader id="step-price" eyebrow="Step 4" title={LISTING_STEP_LABELS.price} />
        <div className={s.fields}>
          <div className={s.row}>
            <TextField
              name="price"
              label="Price in naira"
              inputMode="numeric"
              defaultValue={value("price", listing?.price?.amount)}
              hint="Whole naira. Leave empty if not set."
              error={e.price}
            />
            <SelectField
              name="priceBasis"
              label="Price is per"
              defaultValue={value("priceBasis", listing?.priceBasis) ?? ""}
              error={e.priceBasis}
            >
              <option value="">Not set</option>
              {Object.entries(PRICE_BASIS_LABELS).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </SelectField>
          </div>
          <TextArea
            name="inclusions"
            label="What’s included (optional)"
            defaultValue={value("inclusions", listing?.inclusions?.join("\n"))}
            rows={3}
            hint={`One per line, up to ${LISTING_LIMITS.inclusions.count}.`}
            error={e.inclusions}
          />
        </div>
      </Card>

      <Card>
        <Checkbox
          name="approve"
          defaultChecked={v ? v.approve === "on" : false}
          label="Approve and publish straight away (every step must be complete). Otherwise it waits in the listings queue."
        />
        {e.approve && (
          // Already announced by the notice at the top of the form.
          <p className={s.error}>{e.approve}</p>
        )}
      </Card>

      <div className={s.buttons}>
        <SubmitButton>{listing ? "Save changes" : "Create listing"}</SubmitButton>
        <ButtonLink href={cancelHref} variant="secondary">
          Cancel
        </ButtonLink>
      </div>
    </form>
  );
}
