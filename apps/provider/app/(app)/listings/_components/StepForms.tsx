"use client";

import {
  Alert,
  ButtonLink,
  ButtonRow,
  Card,
  ChipOption,
  ChoiceGroup,
  FieldRow,
  FileRow,
  FormHint,
  FormSectionLabel,
  ImageCropField,
  OptionCard,
  SelectField,
  type SelectOptions,
  SubmitButton,
  TextAreaField,
  TextField,
  UploadZone,
} from "@bloom/app-ui";
import type { ReactNode, RefObject } from "react";
import {
  COVER_CROP,
  DOC_ACCEPT,
  FieldError,
  FileActions,
  IMAGE_ACCEPT,
  UploadStatus,
  useAutoSaveForm as useStepForm,
} from "@/app/_components/FormParts";
import { LISTING_LIMITS, type FormState } from "@bloom/core";
import f from "@/app/_components/formParts.module.css";
import s from "./listings.module.css";

type Action = (prev: FormState, form: FormData) => Promise<FormState>;
type Option = { value: string; label: string };

// Multi-value fields come back from a failed submit as "a,b".
function list(value: string | string[] | undefined): string[] {
  return Array.isArray(value) ? value : value ? value.split(",") : [];
}

function StepShell({
  formAction,
  version,
  stay,
  message,
  children,
}: {
  formAction: (form: FormData) => void;
  version: number;
  stay: RefObject<HTMLButtonElement | null>;
  message?: string;
  children: ReactNode;
}) {
  return (
    <Card key={version} variant="form" as="form" action={formAction} noValidate className={s.form}>
      {/* Default submitter: Enter in a field and file auto-save stay on the step. */}
      <button ref={stay} type="submit" name="intent" value="stay" hidden />
      {children}
      {message && <Alert title={message} />}
    </Card>
  );
}

// Figma action rows: "Save and continue" + Cancel/Back + "Save as draft".
// Listings already submitted have no draft to save, so that button is dropped.
function StepActions({ back, draft }: { back: "cancel" | "back"; draft: boolean }) {
  return (
    <ButtonRow stack>
      <SubmitButton name="intent" value="continue">
        Save and continue
      </SubmitButton>
      {back === "cancel" ? (
        <ButtonLink href="/listings" variant="secondary">
          Cancel
        </ButtonLink>
      ) : (
        <SubmitButton name="intent" value="back" variant="secondary">
          Back
        </SubmitButton>
      )}
      {draft && (
        <SubmitButton name="intent" value="draft" variant="secondary">
          Save as draft
        </SubmitButton>
      )}
    </ButtonRow>
  );
}

export interface BasicsValues {
  title: string;
  categories: string[];
  tags: string;
  description: string;
  websiteUrl: string;
  cover?: UploadedPicture;
  photos: (UploadedPicture & { key: string })[];
}

type UploadedPicture = { name: string; src: string };

// The listing's pictures (warm 732:35076 "Photos and media"): the cover, then
// up to LISTING_LIMITS.photos more, all cropped to the activity page's shape.
// A picked picture saves straight away; "Remove" submits "remove-cover" or
// "remove-photo:<key>".
function Pictures({
  cover,
  photos,
  errors,
  onPicked,
}: {
  cover?: UploadedPicture;
  photos: BasicsValues["photos"];
  errors: { cover?: string; photo?: string };
  onPicked: (input: HTMLInputElement) => void;
}) {
  const room = photos.length < LISTING_LIMITS.photos;
  return (
    <>
      <div className={s.group}>
        <FormSectionLabel as="p">COVER PHOTO</FormSectionLabel>
        <ImageCropField
          name="cover"
          label="cover photo"
          {...COVER_CROP}
          opaque
          accept={IMAGE_ACCEPT}
          current={cover}
          emptyLabel="Upload a cover photo"
          hint="Shown on your activity’s card and at the top of its page. JPG, PNG or WebP, ideally 1500 px wide or more. You can crop it next."
          onPicked={onPicked}
          actions={
            cover && (
              <button type="submit" name="intent" value="remove-cover" formNoValidate className={f.textAction}>
                Remove<span className="visually-hidden"> cover photo</span>
              </button>
            )
          }
          status={<UploadStatus name="cover" />}
        />
        <FieldError>{errors.cover}</FieldError>
      </div>
      <div className={s.group}>
        <FormSectionLabel as="p">MORE PHOTOS (OPTIONAL)</FormSectionLabel>
        {/* Saved photos, then a "＋" slot while there is room (warm 732:35076 "More photos"). */}
        <ul className={s.photos}>
          {photos.map((p, i) => (
            <li key={p.key} className={s.photo}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.src} alt={`Photo ${i + 1}`} className={s.photoImage} />
              <button
                type="submit"
                name="intent"
                value={`remove-photo:${p.key}`}
                formNoValidate
                className={f.textAction}
              >
                Remove<span className="visually-hidden"> photo {i + 1}</span>
              </button>
            </li>
          ))}
          {room && (
            <li className={s.photo}>
              <ImageCropField
                name="photo"
                label="photo"
                layout="tile"
                {...COVER_CROP}
                opaque
                accept={IMAGE_ACCEPT}
                emptyLabel="Add a photo"
                onPicked={onPicked}
                status={<UploadStatus name="photo" />}
              />
            </li>
          )}
        </ul>
        <FormHint>
          Your space, your equipment, children taking part (with a parent’s consent). {photos.length} of{" "}
          {LISTING_LIMITS.photos} photos added. Parents see them under the cover on your activity’s page.
        </FormHint>
        <FieldError>{errors.photo}</FieldError>
      </div>
    </>
  );
}

// Step 1, Figma 439:9835.
export function BasicsForm({
  action,
  initial,
  draft,
  categories,
}: {
  action: Action;
  initial: BasicsValues;
  draft: boolean;
  categories: Option[];
}) {
  const { state, formAction, version, stay, v, e, saveFile } = useStepForm(action, initial);
  const chosen = list(v.categories);
  return (
    <StepShell formAction={formAction} version={version} stay={stay} message={state.message}>
      <TextField
        label="Activity title"
        name="title"
        defaultValue={v.title}
        error={e.title}
        maxLength={LISTING_LIMITS.title.max}
        placeholder="December Swim Camp"
      />
      <ChoiceGroup
        legend="CATEGORIES"
        hint="Parents find it in every category you tick."
        error={e.categories ?? e.category}
      >
        {categories.map((c) => (
          <ChipOption
            key={c.value}
            multiple
            name="categories"
            value={c.value}
            defaultChecked={chosen.includes(c.value)}
          >
            {c.label}
          </ChipOption>
        ))}
      </ChoiceGroup>
      <TextField
        label="Search tags"
        name="tags"
        defaultValue={v.tags}
        error={e.tags}
        hint={`Up to ${LISTING_LIMITS.tags.count} tags, separated with commas`}
        placeholder="Swimming, water safety"
      />
      <TextAreaField
        label="Description"
        name="description"
        defaultValue={v.description}
        error={e.description}
        maxLength={LISTING_LIMITS.description.max}
        placeholder="What children will do, what they will gain, and how sessions run."
      />
      <TextField
        label="Programme page on your website (optional)"
        name="websiteUrl"
        type="url"
        inputMode="url"
        defaultValue={v.websiteUrl}
        error={e.websiteUrl}
        placeholder="https://yourprogramme.com/camp"
      />
      <FormHint>Parents are taken here from this listing. If you leave it empty, we use your profile website.</FormHint>
      <Pictures cover={initial.cover} photos={initial.photos} errors={e} onPicked={saveFile} />
      <StepActions back="cancel" draft={draft} />
    </StepShell>
  );
}

export interface AudienceValues {
  ageBands: string[];
  groupSize: string;
  format: string;
  address: string;
  area: string;
  season: string;
}

// Step 2, Figma 439:9905.
export function AudienceForm({
  action,
  initial,
  draft,
  options,
}: {
  action: Action;
  initial: AudienceValues;
  draft: boolean;
  options: { ageBands: Option[]; groupSizes: SelectOptions; areas: SelectOptions; seasons: SelectOptions };
}) {
  const { state, formAction, version, stay, v, e } = useStepForm(action, initial);
  const bands = list(v.ageBands);
  return (
    <StepShell formAction={formAction} version={version} stay={stay} message={state.message}>
      <ChoiceGroup legend="AGE BANDS" error={e.ageBands}>
        {options.ageBands.map((b) => (
          <ChipOption key={b.value} multiple name="ageBands" value={b.value} defaultChecked={bands.includes(b.value)}>
            {b.label}
          </ChipOption>
        ))}
      </ChoiceGroup>
      <div className={s.narrow}>
        <SelectField
          label="Group size"
          name="groupSize"
          defaultValue={v.groupSize}
          error={e.groupSize}
          options={options.groupSizes}
          placeholder="Choose"
        />
      </div>
      <hr className={f.divider} />
      <ChoiceGroup legend="DELIVERY FORMAT" layout="cards" error={e.format}>
        <OptionCard
          name="format"
          value="venue"
          defaultChecked={v.format === "venue"}
          title="At a venue"
          description="Children come to a location. An exact address is required."
        />
        <OptionCard
          name="format"
          value="home"
          defaultChecked={v.format === "home"}
          title="Provider visits home"
          description="You travel to the child. Set the area you cover."
        />
        <OptionCard
          name="format"
          value="online"
          defaultChecked={v.format === "online"}
          title="Online"
          description="Delivered over video. No address needed."
        />
      </ChoiceGroup>
      <hr className={f.divider} />
      <FormSectionLabel as="p">LOCATION</FormSectionLabel>
      {/* Address only for venues, area hidden for online (CSS :has on the format radios). */}
      <div className={s.venueOnly}>
        <TextField
          label="Venue address"
          name="address"
          defaultValue={v.address}
          error={e.address}
          maxLength={LISTING_LIMITS.address.max}
          placeholder="14 Pool Lane, Gbagada Phase 2, Lagos"
        />
      </div>
      <FieldRow>
        <div className={s.notOnline}>
          <SelectField
            label="Area"
            name="area"
            defaultValue={v.area}
            error={e.area}
            options={options.areas}
            placeholder="Choose an area"
          />
        </div>
        <SelectField
          label="Season"
          name="season"
          defaultValue={v.season}
          error={e.season}
          options={options.seasons}
          placeholder="Choose a season"
        />
      </FieldRow>
      <StepActions back="back" draft={draft} />
    </StepShell>
  );
}

export interface ScheduleValues {
  scheduleKind: string;
  days: string[];
  startTime: string;
  endTime: string;
  frequency: string;
  firstSession: string;
  lastSession: string;
  date: string;
  oneOffStart: string;
  durationMinutes: string;
}

// Step 3, Figma 439:9990 (recurring) and 439:10076 (one-off). Both sets of
// fields are in the form; CSS shows the ones for the chosen type.
export function ScheduleForm({
  action,
  initial,
  draft,
  options,
}: {
  action: Action;
  initial: ScheduleValues;
  draft: boolean;
  options: { days: Option[]; frequencies: SelectOptions; durations: SelectOptions };
}) {
  const { state, formAction, version, stay, v, e } = useStepForm(action, initial);
  const days = list(v.days);
  return (
    <StepShell formAction={formAction} version={version} stay={stay} message={state.message}>
      <ChoiceGroup legend="PROGRAMME TYPE" layout="cardsRow" error={e.scheduleKind}>
        <OptionCard
          name="scheduleKind"
          value="recurring"
          defaultChecked={v.scheduleKind === "recurring"}
          title="Recurring"
          description="Repeats on set days, such as weekly classes."
        />
        <OptionCard
          name="scheduleKind"
          value="one_off"
          defaultChecked={v.scheduleKind === "one_off"}
          title="One-off"
          description="Happens once, such as a camp or workshop."
        />
      </ChoiceGroup>
      <hr className={f.divider} />
      <div className={`${s.panel} ${s.recurring}`}>
        <ChoiceGroup legend="DAYS" error={e.days}>
          {options.days.map((d) => (
            <ChipOption key={d.value} multiple name="days" value={d.value} defaultChecked={days.includes(d.value)}>
              {d.label}
            </ChipOption>
          ))}
        </ChoiceGroup>
        <FieldRow columns={3}>
          <TextField label="Start time" name="startTime" type="time" defaultValue={v.startTime} error={e.startTime} />
          <TextField label="End time" name="endTime" type="time" defaultValue={v.endTime} error={e.endTime} />
          <SelectField
            label="Frequency"
            name="frequency"
            defaultValue={v.frequency}
            error={e.frequency}
            options={options.frequencies}
            placeholder="Choose"
          />
        </FieldRow>
        <FieldRow>
          <TextField
            label="First session"
            name="firstSession"
            type="date"
            defaultValue={v.firstSession}
            error={e.firstSession}
          />
          <TextField
            label="Last session (optional)"
            name="lastSession"
            type="date"
            defaultValue={v.lastSession}
            error={e.lastSession}
          />
        </FieldRow>
      </div>
      <div className={`${s.panel} ${s.oneOff}`}>
        <FieldRow columns={3}>
          <TextField label="Date" name="date" type="date" defaultValue={v.date} error={e.date} />
          <TextField
            label="Start time"
            name="oneOffStart"
            type="time"
            defaultValue={v.oneOffStart}
            error={e.oneOffStart}
          />
          <SelectField
            label="Duration"
            name="durationMinutes"
            defaultValue={v.durationMinutes}
            error={e.durationMinutes}
            options={options.durations}
            placeholder="Choose"
          />
        </FieldRow>
      </div>
      <StepActions back="back" draft={draft} />
    </StepShell>
  );
}

export interface PriceValues {
  priceBasis: string;
  price: string;
  inclusions: string[];
  extraCosts: { label: string; amount: string }[];
  priceList?: string;
}

// Step 4, Figma 439:10150.
export function PriceForm({
  action,
  initial,
  draft,
  bases,
}: {
  action: Action;
  initial: PriceValues;
  draft: boolean;
  bases: SelectOptions;
}) {
  const { state, formAction, version, stay, v, e, autoSave } = useStepForm(action, initial);
  const inclusions = list(v.inclusions);
  return (
    <StepShell formAction={formAction} version={version} stay={stay} message={state.message}>
      <FieldRow>
        <SelectField
          label="Price basis"
          name="priceBasis"
          defaultValue={v.priceBasis}
          error={e.priceBasis}
          options={bases}
          placeholder="Choose"
        />
        <TextField
          label="Price (₦)"
          name="price"
          inputMode="numeric"
          defaultValue={v.price}
          error={e.price}
          placeholder="45,000"
        />
      </FieldRow>
      <hr className={f.divider} />
      <ChoiceGroup legend="WHAT IS INCLUDED" error={e.newInclusion}>
        {inclusions.map((item) => (
          <ChipOption key={item} multiple name="inclusions" value={item} defaultChecked>
            {item}
            <span aria-hidden="true">&nbsp;&nbsp;✕</span>
          </ChipOption>
        ))}
        <details className={s.addChip} open={!!e.newInclusion || undefined}>
          <summary>＋ Add item</summary>
          <div className={s.addInline}>
            <TextField
              label="Item"
              name="newInclusion"
              defaultValue={state.values?.newInclusion}
              maxLength={LISTING_LIMITS.inclusions.length}
              placeholder="Swim cap"
            />
            <SubmitButton name="intent" value="add-inclusion" variant="secondary" size="sm">
              Add
            </SubmitButton>
          </div>
        </details>
      </ChoiceGroup>
      <div className={s.group}>
        <FormSectionLabel as="p">EXTRA COSTS (IF ANY)</FormSectionLabel>
        {initial.extraCosts.map((x, i) => (
          <div key={i} className={s.extra}>
            <span className={s.extraLabel}>{x.label}</span>
            <span className={s.extraAmount}>{x.amount}</span>
            <button type="submit" name="intent" value={`remove-extra:${i}`} formNoValidate className={f.textAction}>
              Remove<span className="visually-hidden"> {x.label}</span>
            </button>
          </div>
        ))}
        <details className={f.addBox} open={!!e.extra || undefined}>
          <summary>＋ Add an extra cost</summary>
          <div className={f.addBody}>
            <FieldRow>
              <TextField
                label="What it is for"
                name="extraLabel"
                defaultValue={state.values?.extraLabel}
                maxLength={LISTING_LIMITS.extraCosts.label}
                placeholder="Swimwear and towel — bring your own"
              />
              <TextField
                label="Amount (₦)"
                name="extraAmount"
                inputMode="numeric"
                defaultValue={state.values?.extraAmount}
                placeholder="0"
              />
            </FieldRow>
            <FieldError>{e.extra}</FieldError>
            <div>
              <SubmitButton name="intent" value="add-extra" variant="secondary" size="sm">
                Add extra cost
              </SubmitButton>
            </div>
          </div>
        </details>
      </div>
      <hr className={f.divider} />
      {initial.priceList ? (
        <FileRow
          name={initial.priceList}
          meta="Price list · sent from quick actions in chat"
          actions={
            <FileActions
              label="price list"
              name="priceList"
              accept={DOC_ACCEPT}
              removeIntent="remove-price-list"
              onPick={autoSave}
            />
          }
        />
      ) : (
        <UploadZone
          label="Upload a price list or policy PDF (optional) — used for quick actions in chat"
          name="priceList"
          accept={DOC_ACCEPT}
          onChange={autoSave}
        />
      )}
      {!initial.priceList && <UploadStatus name="priceList" />}
      <FieldError>{e.priceList}</FieldError>
      <StepActions back="back" draft={draft} />
    </StepShell>
  );
}
