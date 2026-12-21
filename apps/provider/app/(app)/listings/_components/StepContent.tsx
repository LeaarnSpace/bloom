import {
  AGE_BANDS,
  CATEGORIES,
  LISTING_STEP_LABELS,
  LISTING_STEPS,
  WEEKDAYS,
  WEEKDAY_SHORT_LABELS,
  type Listing,
  type ListingInput,
  type ListingStep,
  type Provider,
  listingCategories,
  formatCount,
} from "@bloom/core";
import { formatMoney } from "@bloom/app-ui";
import type { ReactNode } from "react";
import { saveListingStep } from "@/app/actions/listings";
import { areaValue, getAreaOptions } from "@/lib/areas";
import {
  FREQUENCY_OPTIONS,
  GROUP_SIZE_OPTIONS,
  PRICE_BASIS_OPTIONS,
  SEASON_OPTIONS,
  durationOptions,
} from "@/lib/options";
import { blankListing } from "@/lib/listing-view";
import { fileUrl } from "@/lib/uploads";
import { AudienceForm, BasicsForm, PriceForm, ScheduleForm } from "./StepForms";
import { StepFrame } from "./StepFrame";

// Copy for each step, from the frames. The heading is the step's name unless set here.
const COPY: Record<ListingStep, { title?: string; lead: string; tips: string[] }> = {
  basics: {
    lead: "Give parents the essentials first. A clear title, useful tags and a specific description help the right families find you.",
    tips: [
      "Use a clear name parents would search for",
      "Describe what a child will do and gain",
      "Add a bright, honest cover photo, and more photos if you have them",
    ],
  },
  audience: {
    lead: "Tell parents who it suits and how the activity works.",
    tips: [
      "Select every age band the programme suits so parents see the right fit",
      "Online and at-home listings are shown with a label",
    ],
  },
  schedule: {
    title: "When does it run?",
    lead: "Choose recurring for regular classes, or one-off for camps, workshops and single events.",
    tips: ["Recurring listings show days, times and frequency", "One-off listings show a single date and duration"],
  },
  price: {
    lead: "State the full price and spell out what families get. Be upfront about anything they need to pay for separately.",
    tips: [
      "Say what is and is not included",
      "List any extra costs up front",
      "Upload a price list to send in one tap in chat",
    ],
  },
};

const DAY_LABELS = WEEKDAYS.map((d) => ({ value: d, label: WEEKDAY_SHORT_LABELS[d] }));
const AGE_OPTIONS = AGE_BANDS.map((b) => ({ value: b.id, label: `${b.min}–${b.max} years` }));
const CATEGORY_CHOICES = CATEGORIES.map((c) => ({ value: c.name, label: c.short }));

async function form(step: ListingStep, listing: Listing | null, input: ListingInput): Promise<ReactNode> {
  const action = saveListingStep.bind(null, step, listing?.id ?? null);
  const draft = !listing || listing.status === "draft";
  switch (step) {
    case "basics":
      return (
        <BasicsForm
          action={action}
          draft={draft}
          categories={CATEGORY_CHOICES}
          initial={{
            title: input.title,
            categories: listingCategories(input),
            tags: (input.tags ?? []).join(", "),
            description: input.description,
            websiteUrl: input.websiteUrl ?? "",
            cover: input.cover && { name: input.cover.name, src: fileUrl(input.cover) },
            photos: (input.photos ?? []).map((p) => ({ key: p.key, name: p.name, src: fileUrl(p, 320) })),
          }}
        />
      );
    case "audience":
      return (
        <AudienceForm
          action={action}
          draft={draft}
          options={{
            ageBands: AGE_OPTIONS,
            groupSizes: GROUP_SIZE_OPTIONS,
            areas: await getAreaOptions(),
            seasons: SEASON_OPTIONS,
          }}
          initial={{
            ageBands: input.ageBands ?? [],
            groupSize: input.groupSize ?? "",
            format: input.format ?? "",
            address: input.address ?? "",
            area: areaValue(input.city, input.area),
            season: input.season ?? "",
          }}
        />
      );
    case "schedule": {
      const sch = input.schedule;
      return (
        <ScheduleForm
          action={action}
          draft={draft}
          options={{
            days: DAY_LABELS,
            frequencies: FREQUENCY_OPTIONS,
            durations: durationOptions(sch?.kind === "one_off" ? sch.durationMinutes : undefined),
          }}
          initial={{
            scheduleKind: sch?.kind ?? "",
            days: sch?.kind === "recurring" ? sch.days : [],
            startTime: sch?.kind === "recurring" ? sch.startTime : "",
            endTime: sch?.kind === "recurring" ? sch.endTime : "",
            frequency: sch?.kind === "recurring" ? sch.frequency : "",
            firstSession: sch?.kind === "recurring" ? sch.firstSession : "",
            lastSession: sch?.kind === "recurring" ? (sch.lastSession ?? "") : "",
            date: sch?.kind === "one_off" ? sch.date : "",
            oneOffStart: sch?.kind === "one_off" ? sch.startTime : "",
            durationMinutes: sch?.kind === "one_off" ? String(sch.durationMinutes) : "",
          }}
        />
      );
    }
    case "price":
      return (
        <PriceForm
          action={action}
          draft={draft}
          bases={PRICE_BASIS_OPTIONS}
          initial={{
            priceBasis: input.priceBasis ?? "",
            price: input.price ? formatCount(input.price.amount) : "",
            inclusions: input.inclusions ?? [],
            extraCosts: (input.extraCosts ?? []).map((x) => ({ label: x.label, amount: formatMoney(x.amount) })),
            priceList: input.priceList?.name,
          }}
        />
      );
  }
}

export async function StepContent({
  step,
  listing,
  provider,
}: {
  step: ListingStep;
  listing: Listing | null;
  provider: Provider;
}) {
  const input = listing ?? blankListing(provider);
  const copy = COPY[step];
  const lead =
    step === "schedule" && input.schedule?.kind === "one_off"
      ? "For a single event, add the exact date, start time and total duration."
      : copy.lead;
  return (
    <StepFrame
      step={LISTING_STEPS.indexOf(step)}
      title={copy.title ?? LISTING_STEP_LABELS[step]}
      lead={lead}
      tips={copy.tips}
      listing={listing}
      draftInput={input}
    >
      {await form(step, listing, input)}
    </StepFrame>
  );
}
