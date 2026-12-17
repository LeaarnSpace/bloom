"use client";

import { useActionState, useState, type ReactNode } from "react";
import {
  EVENT_AGE_MAX,
  EVENT_AGE_MIN,
  EVENT_GENRES,
  NIGERIAN_STATES,
  stateLabel,
  type Location,
  EVENT_TYPE_LABELS,
  EVENT_TYPES,
  daySetOf,
  type BloomEvent,
  initialFormState,
  type FormState,
} from "@bloom/core";
import { shrinkPicture } from "@/ui/shrinkPicture";
import {
  ButtonLink,
  Card,
  CardHeader,
  Checkbox,
  FileDrop,
  Notice,
  SelectField,
  SubmitButton,
  TextArea,
  TextField,
} from "@/ui";
import { AreaField } from "../_components/AreaField";
import s from "./events.module.css";
import { PriceTiersField, tierRows } from "./PriceTiersField";

// Admin form for adding an event or editing one: everything the What's on
// pages show, on one page.
export function EventForm({
  action,
  event,
  locations,
  cancelHref,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  event?: BloomEvent;
  /** The saved areas of each state (the Areas page). */
  locations: Location[];
  cancelHref: string;
}) {
  const [state, formAction] = useActionState(action, initialFormState);
  const v = state.values;
  const e = state.errors ?? {};
  // After a failed submit show what was typed; otherwise the saved event.
  const value = (name: string, saved?: string | number) =>
    v ? v[name] : saved === undefined ? undefined : String(saved);
  const [online, setOnline] = useState(v ? v.online === "on" : (event?.online ?? false));
  const [repeats, setRepeats] = useState<string>(v?.repeats ?? event?.repeats ?? "none");
  const [tiered, setTiered] = useState(v ? v.tiered === "on" : !!event?.priceTiers);
  const [stateName, setStateName] = useState(value("state", event?.state) ?? "Lagos");
  const areas = locations.find((l) => l.state === stateName)?.areas ?? [];

  return (
    <form key={state.attempt ?? 0} action={formAction} className={s.form} noValidate>
      {state.message && <Notice tone="error">{state.message}</Notice>}

      <Card aria-labelledby="basics">
        <CardHeader id="basics" eyebrow="1" title="The event" />
        <div className={s.fields}>
          <TextField
            name="title"
            label="Title"
            defaultValue={value("title", event?.title)}
            error={e.title}
            maxLength={120}
            required
          />
          <TextField
            name="organiserName"
            label="Organiser"
            hint="Shown as “By …” and “Hosted by …”."
            defaultValue={value("organiserName", event?.organiserName)}
            error={e.organiserName}
            required
          />
          <div className={s.row}>
            <SelectField
              name="type"
              label="Kind of event"
              defaultValue={value("type", event?.type) ?? "weekly"}
              error={e.type}
            >
              {EVENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {EVENT_TYPE_LABELS[t]}
                </option>
              ))}
            </SelectField>
            <SelectField name="genre" label="Genre" defaultValue={value("genre", event?.genre) ?? ""} error={e.genre}>
              <option value="">Not set</option>
              {EVENT_GENRES.map((g) => (
                <optgroup key={g.group} label={g.group}>
                  {g.genres.map((genre) => (
                    <option key={genre} value={genre}>
                      {genre}
                    </option>
                  ))}
                </optgroup>
              ))}
            </SelectField>
          </div>
          <TextArea
            name="summary"
            label="Summary"
            hint="One or two sentences for the event cards."
            rows={2}
            maxLength={300}
            defaultValue={value("summary", event?.summary)}
            error={e.summary}
          />
          <TextArea
            name="description"
            label="About this event"
            rows={5}
            defaultValue={value("description", event?.description)}
            error={e.description}
          />
          <PictureField
            field="picture"
            current={value("imageUrl", event?.imageUrl)}
            label="Picture"
            error={e.picture ?? e.imageUrl}
            hint={
              <>
                What the event cards show, and the event page too unless it has its own below. JPG, PNG or WebP. For
                Instagram, save the picture from the post and drop it here.{" "}
                {value("imageUrl", event?.imageUrl)
                  ? "Left empty, the current picture stays."
                  : "Left empty, saving takes the picture from the organiser’s page, if it has one."}
              </>
            }
          />
          <PictureField
            field="pagePicture"
            current={value("pageImageUrl", event?.pageImageUrl)}
            label="Event page picture (optional)"
            error={e.pagePicture}
            hint="A different picture for the top of the event page, e.g. a wide banner. Left empty, the page shows the picture above."
          />
        </div>
      </Card>

      <Card aria-labelledby="when">
        <CardHeader id="when" eyebrow="2" title="When" />
        <div className={s.fields}>
          <div className={s.row3}>
            <TextField
              name="startDate"
              type="date"
              label={repeats === "none" ? "Date" : repeats === "daily" ? "First day" : "First date"}
              defaultValue={value("startDate", event?.startDate)}
              error={e.startDate}
            />
            <TextField
              name="startTime"
              type="time"
              label="Starts"
              defaultValue={value("startTime", event?.startTime)}
              error={e.startTime}
            />
            <TextField
              name="endTime"
              type="time"
              label="Ends"
              defaultValue={value("endTime", event?.endTime)}
              error={e.endTime}
            />
          </div>
          <div className={s.row}>
            <SelectField
              name="repeats"
              label="Repeats"
              defaultValue={repeats}
              onChange={(ev) => setRepeats(ev.target.value)}
            >
              <option value="none">Doesn’t repeat</option>
              <option value="weekly">Every week, same day and time</option>
              <option value="daily">Every day, from the date to a last day</option>
            </SelectField>
            {repeats !== "none" && (
              <TextField
                name="repeatUntil"
                type="date"
                label={repeats === "daily" ? "Last day" : "Last date"}
                hint={repeats === "daily" ? undefined : "Leave empty if it carries on."}
                defaultValue={value("repeatUntil", event?.repeatUntil)}
                error={e.repeatUntil}
              />
            )}
          </div>
          {repeats === "daily" && (
            <SelectField
              name="days"
              label="On"
              defaultValue={value("days", daySetOf(event?.days)) ?? ""}
              error={e.days}
            >
              <option value="">Every day</option>
              <option value="weekdays">Weekdays only (Mon–Fri)</option>
              <option value="weekends">Weekends only (Sat–Sun)</option>
            </SelectField>
          )}
          <p className={s.muted}>Times are Lagos time.</p>
        </div>
      </Card>

      <Card aria-labelledby="where">
        <CardHeader id="where" eyebrow="3" title="Where" />
        <div className={s.fields}>
          <Checkbox
            name="online"
            label="It’s online"
            defaultChecked={online}
            onChange={(ev) => setOnline(ev.target.checked)}
          />
          {!online && (
            <>
              <TextField
                name="venueName"
                label="Venue name"
                defaultValue={value("venueName", event?.venueName)}
                error={e.venueName}
              />
              <TextField
                name="venueAddress"
                label="Address"
                hint="As the organiser gave it. Shown on the event page."
                defaultValue={value("venueAddress", event?.venueAddress)}
                error={e.venueAddress}
              />
              <div className={s.row}>
                <SelectField
                  name="state"
                  label="State"
                  value={stateName}
                  onChange={(ev) => setStateName(ev.target.value)}
                  error={e.state}
                >
                  {NIGERIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {stateLabel(st)}
                    </option>
                  ))}
                </SelectField>
                <AreaField
                  key={stateName}
                  state={stateName}
                  areas={areas}
                  allowNew
                  defaultValue={
                    stateName === (value("state", event?.state) ?? "Lagos") ? value("area", event?.area) : undefined
                  }
                  error={e.area}
                />
              </div>
            </>
          )}
        </div>
      </Card>

      <Card aria-labelledby="who">
        <CardHeader id="who" eyebrow="4" title="Ages and price" />
        <div className={s.fields}>
          <div className={s.row}>
            <TextField
              name="ageMin"
              type="number"
              inputMode="numeric"
              min={EVENT_AGE_MIN}
              max={EVENT_AGE_MAX}
              label="Youngest age"
              defaultValue={value("ageMin", event?.ageMin)}
              error={e.ageMin}
            />
            <TextField
              name="ageMax"
              type="number"
              inputMode="numeric"
              min={EVENT_AGE_MIN}
              max={EVENT_AGE_MAX}
              label="Oldest age"
              defaultValue={value("ageMax", event?.ageMax)}
              error={e.ageMax}
            />
          </div>
          <TextField
            name="attendanceNote"
            label="Attendance"
            hint="e.g. “Drop-off allowed. Coaches stay with the group.”"
            defaultValue={value("attendanceNote", event?.attendanceNote)}
            error={e.attendanceNote}
          />
          <Checkbox
            name="tiered"
            label="More than one price (e.g. Regular, VIP, Family of 4)"
            checked={tiered}
            onChange={(e) => setTiered(e.target.checked)}
          />
          {tiered && <PriceTiersField initial={tierRows(v?.priceTiers, event?.priceTiers)} error={e.priceTiers} />}
          <div className={s.row3}>
            {!tiered && (
              <>
                <TextField
                  name="price"
                  inputMode="numeric"
                  label="Price per child (₦)"
                  hint="0 for free."
                  defaultValue={value("price", event?.price)}
                  error={e.price}
                />
                <TextField
                  name="originalPrice"
                  inputMode="numeric"
                  label="Usual price (₦)"
                  hint="Only for a Bloom discount."
                  defaultValue={value("originalPrice", event?.originalPrice)}
                  error={e.originalPrice}
                />
              </>
            )}
            <TextField
              name="slotsLeft"
              inputMode="numeric"
              label="Places left"
              hint="Optional."
              defaultValue={value("slotsLeft", event?.slotsLeft)}
              error={e.slotsLeft}
            />
          </div>
          <SelectField name="tier" label="Listing" defaultValue={value("tier", event?.tier) ?? "free"} error={e.tier}>
            <option value="free">Standard</option>
            <option value="spotlight">Spotlight (shown first, marked ★)</option>
          </SelectField>
        </div>
      </Card>

      <Card aria-labelledby="extras">
        <CardHeader id="extras" eyebrow="5" title="Good to know" />
        <div className={s.fields}>
          <TextArea
            name="whatToBring"
            label="What to bring"
            hint="One item per line."
            rows={3}
            defaultValue={value("whatToBring", event?.whatToBring.join("\n"))}
          />
          <TextArea
            name="safetyPoints"
            label="Safety and trust"
            hint="One point per line, e.g. “Certified lifeguards”."
            rows={3}
            defaultValue={value("safetyPoints", event?.safetyPoints.join("\n"))}
          />
          <TextArea
            name="arrivalNotes"
            label="Arrival"
            rows={2}
            defaultValue={value("arrivalNotes", event?.arrivalNotes)}
          />
          <TextField
            name="websiteUrl"
            type="url"
            label="Organiser’s page for this event"
            defaultValue={value("websiteUrl", event?.websiteUrl)}
            error={e.websiteUrl}
          />
          <TextArea
            name="notes"
            label="Internal notes"
            hint="Never shown on the site."
            rows={2}
            defaultValue={value("notes", event?.notes)}
          />
        </div>
      </Card>

      {!event && (
        <Card aria-labelledby="origin">
          <CardHeader id="origin" eyebrow="6" title="Where it came from" />
          <div className={s.fields}>
            <TextField
              name="submitterEmail"
              type="email"
              label="Organiser’s email"
              hint="Optional. Never shown on the site."
              defaultValue={value("submitterEmail")}
              error={e.submitterEmail}
            />
            <TextField
              name="sourceUrl"
              type="url"
              label="Found at"
              hint="Optional. The page this event was copied from."
              defaultValue={value("sourceUrl")}
              error={e.sourceUrl}
            />
            <Checkbox
              name="approve"
              label="Approve now, so it goes straight on the site"
              defaultChecked={v?.approve === "on"}
            />
          </div>
        </Card>
      )}

      <div className={s.buttons}>
        <SubmitButton>{event ? "Save changes" : "Add event"}</SubmitButton>
        <ButtonLink href={cancelHref} variant="secondary">
          Cancel
        </ButtonLink>
      </div>
    </form>
  );
}

// A current picture (kept unless removed or replaced) and an upload. Large
// pictures are shrunk before they're sent, so both pictures fit in one save.
function PictureField({
  field,
  current,
  label,
  hint,
  error,
}: {
  /** The main picture, or the event page's own. */
  field: "picture" | "pagePicture";
  current?: string;
  label: string;
  hint: ReactNode;
  error?: string;
}) {
  const [removing, setRemoving] = useState(false);
  const names =
    field === "picture"
      ? { url: "imageUrl", remove: "removePicture" }
      : { url: "pageImageUrl", remove: "removePagePicture" };
  return (
    <div className={s.fields}>
      {current && (
        <>
          <input type="hidden" name={names.url} value={current} />
          {/* Bloom's own copy, from the public bucket or the site. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={current} alt="" className={`${s.image} ${removing ? s.imageRemoved : ""}`} />
          <Checkbox
            name={names.remove}
            label="Remove this picture"
            checked={removing}
            onChange={(ev) => setRemoving(ev.target.checked)}
          />
        </>
      )}
      <FileDrop
        name={field}
        accept="image/jpeg,image/png,image/webp"
        label={current ? `Replace the ${label.toLowerCase()}` : label}
        hint={hint}
        error={error}
        prepare={shrinkPicture}
      />
    </div>
  );
}
