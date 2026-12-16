import type { ActivityCard } from "./card";
import type { ActivityPage, ProviderPage } from "./detail";

// The words of an activity's and a provider's page, the same in both designs
// (clean's, Figma 434:5516 and 434:5725).

export const DETAIL_COPY = {
  verified: "Bloom Verified",
  about: "About this programme",
  included: "What is included",
  extras: "Extra costs",
  where: "Where it happens",
  addressNote: "Address as provided by the provider.",
  directions: "Get directions",
  reviewsEyebrow: "TRUST AND REVIEWS",
  reviews: "What parents say",
  checks: "Provider information and checks",
  seeProvider: "View provider profile",
  related: "More activities",
  whatsapp: "Enquire on WhatsApp",
  call: "Call provider",
  email: "Email provider",
  website: "Visit provider’s website",
  noContacts: "This provider hasn’t shared contact details yet.",
  over: "This activity has finished. Contact the provider to ask about the next one.",
  reportActivity: "Something not right about this activity or the provider?",
  reportProvider: "Something not right about this provider?",
  report: "Report a concern",
};

/** "/ programme", beside a price; "" without one. */
export const basisText = (a: Pick<ActivityCard, "priceBasis">) => (a.priceBasis ? `/ ${a.priceBasis}` : "");

/** The facts on an activity's page; ones not given are left out. */
export function activityFacts({ card, groupSize }: ActivityPage): { label: string; value: string }[] {
  const price = card.priceBasis ? `${card.priceLabel} per ${card.priceBasis}` : card.priceLabel;
  return [
    { label: "Dates & schedule", value: card.dates },
    { label: "Times", value: card.when },
    { label: "Age range", value: card.ages },
    { label: "Format", value: card.formatLabel },
    { label: "Group size", value: groupSize ?? "" },
    { label: "Price", value: price },
  ].filter((fact) => fact.value);
}

/** "6 years of experience" */
export const experience = (years: number) => `${years} ${years === 1 ? "year" : "years"} of experience`;

/** "Programmes by Bluewave Swim School" */
export const programmesBy = (provider: { name: string }) => `Programmes by ${provider.name}`;

/** "3 programmes are open for enquiries." */
export const openActivities = ({ activities }: Pick<ProviderPage, "activities">) =>
  activities.length
    ? `${activities.length} ${activities.length === 1 ? "programme is" : "programmes are"} open for enquiries.`
    : "No programmes are open for enquiries right now.";
